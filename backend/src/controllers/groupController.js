// Group controller: create/list/fetch groups, add expenses, and record settle-up payments.
const mongoose = require('mongoose');
const Group = require('../models/Group');
const Expense = require('../models/Expense');
const Settlement = require('../models/Settlement');
const User = require('../models/User');
const { splitEqually } = require('../utils/split');
const { computeBalances } = require('../utils/balances');
const { suggestSettlements } = require('../utils/settlements');

const MIN_AMOUNT = 100; // ₹1.00 in paise
const MAX_AMOUNT = 10000000; // ₹1,00,000.00 in paise
const OBJECT_ID_REGEX = /^[0-9a-fA-F]{24}$/;

const isId = (v) => typeof v === 'string' && OBJECT_ID_REGEX.test(v) && mongoose.Types.ObjectId.isValid(v);

exports.createGroup = async (req, res) => {
  try {
    const { name, memberIds } = req.body || {};
    if (typeof name !== 'string' || !name.trim()) {
      return res.status(400).json({ message: 'Group name is required' });
    }
    if (!Array.isArray(memberIds) || !memberIds.every(isId)) {
      return res.status(400).json({ message: 'memberIds must be an array of valid user IDs' });
    }

    // Creator is always added as a member, duplicates removed
    const members = [...new Set([req.user.id, ...memberIds])];
    if (members.length < 2) {
      return res.status(400).json({ message: 'A group needs at least 2 members' });
    }

    const found = await User.countDocuments({ _id: { $in: members } });
    if (found !== members.length) {
      return res.status(400).json({ message: 'One or more selected users do not exist' });
    }

    const group = await Group.create({
      name: name.trim(),
      members,
      createdBy: req.user.id,
    });
    const populated = await group.populate('members', 'name email');
    res.status(201).json(populated);
  } catch (err) {
    console.error('Create group error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.listGroups = async (req, res) => {
  try {
    const groups = await Group.find({ members: req.user.id })
      .populate('members', 'name email')
      .sort({ createdAt: -1 });

    // Attach simple summary info (expense count, total spent, and logged-in user's balance)
    const results = await Promise.all(
      groups.map(async (g) => {
        const [expenses, settlements] = await Promise.all([
          Expense.find({ groupId: g._id }),
          Settlement.find({ groupId: g._id }),
        ]);
        const memberIds = g.members.map((m) => m._id.toString());
        const bal = computeBalances(memberIds, expenses, settlements);
        const totalSpent = expenses.reduce((sum, e) => sum + e.amount, 0);

        return {
          _id: g._id,
          name: g.name,
          members: g.members,
          createdBy: g.createdBy,
          createdAt: g.createdAt,
          expenseCount: expenses.length,
          totalSpent,
          myBalance: bal[req.user.id] || 0,
        };
      })
    );

    res.json(results);
  } catch (err) {
    console.error('List groups error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.addExpense = async (req, res) => {
  try {
    if (!isId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid group ID' });
    }
    const group = await Group.findById(req.params.id);
    if (!group) {
      return res.status(404).json({ message: 'Group not found' });
    }

    const memberIds = group.members.map((m) => m.toString());
    if (!memberIds.includes(req.user.id)) {
      return res.status(403).json({ message: 'You are not a member of this group' });
    }

    const { description, amount, paidBy } = req.body || {};
    if (typeof description !== 'string' || !description.trim()) {
      return res.status(400).json({ message: 'Description is required' });
    }
    if (!Number.isInteger(amount) || amount < MIN_AMOUNT || amount > MAX_AMOUNT) {
      return res
        .status(400)
        .json({ message: 'Amount must be an integer in paise between 100 (₹1) and 10000000 (₹1,00,000)' });
    }
    if (!isId(paidBy) || !memberIds.includes(paidBy)) {
      return res.status(400).json({ message: 'paidBy must be a valid member of this group' });
    }

    const parts = splitEqually(amount, memberIds.length);
    const shares = memberIds.map((id, i) => ({ userId: id, amount: parts[i] }));

    const expense = await Expense.create({
      groupId: group._id,
      description: description.trim(),
      amount,
      paidBy,
      shares,
    });
    res.status(201).json(expense);
  } catch (err) {
    console.error('Add expense error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.addSettlement = async (req, res) => {
  try {
    if (!isId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid group ID' });
    }
    const group = await Group.findById(req.params.id);
    if (!group) {
      return res.status(404).json({ message: 'Group not found' });
    }

    const memberIds = group.members.map((m) => m.toString());
    if (!memberIds.includes(req.user.id)) {
      return res.status(403).json({ message: 'You are not a member of this group' });
    }

    const { from, to, amount, note } = req.body || {};
    if (!isId(from) || !memberIds.includes(from)) {
      return res.status(400).json({ message: 'Payer (from) must be a member of this group' });
    }
    if (!isId(to) || !memberIds.includes(to)) {
      return res.status(400).json({ message: 'Receiver (to) must be a member of this group' });
    }
    if (from === to) {
      return res.status(400).json({ message: 'Payer and receiver cannot be the same person' });
    }
    if (!Number.isInteger(amount) || amount < 1 || amount > MAX_AMOUNT) {
      return res.status(400).json({ message: 'Settlement amount must be an integer in paise between 1 and 10000000' });
    }

    const settlement = await Settlement.create({
      groupId: group._id,
      from,
      to,
      amount,
      note: typeof note === 'string' ? note.trim() : '',
    });
    res.status(201).json(settlement);
  } catch (err) {
    console.error('Add settlement error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.getGroup = async (req, res) => {
  try {
    if (!isId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid group ID' });
    }
    const group = await Group.findById(req.params.id).populate('members', 'name email');
    if (!group) {
      return res.status(404).json({ message: 'Group not found' });
    }

    const memberIds = group.members.map((m) => m._id.toString());
    if (!memberIds.includes(req.user.id)) {
      return res.status(403).json({ message: 'You are not a member of this group' });
    }

    const [expenses, settlements] = await Promise.all([
      Expense.find({ groupId: group._id }).sort({ createdAt: -1 }),
      Settlement.find({ groupId: group._id }).sort({ createdAt: -1 }),
    ]);

    const balMap = computeBalances(memberIds, expenses, settlements);
    const nameMap = {};
    const balances = group.members.map((m) => {
      const uid = m._id.toString();
      nameMap[uid] = m.name;
      return {
        userId: uid,
        name: m.name,
        email: m.email,
        balance: balMap[uid],
      };
    });

    const suggestions = suggestSettlements(balMap).map((s) => ({
      ...s,
      fromName: nameMap[s.from] || 'Unknown',
      toName: nameMap[s.to] || 'Unknown',
    }));

    const totalSpent = expenses.reduce((sum, e) => sum + e.amount, 0);

    res.json({ group, expenses, settlements, balances, suggestions, totalSpent });
  } catch (err) {
    console.error('Get group error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
};
