// Mongoose model for a shared expense; all money values are integers in paise.
const mongoose = require('mongoose');

const expenseSchema = new mongoose.Schema(
  {
    groupId: { type: mongoose.Schema.Types.ObjectId, ref: 'Group', required: true, index: true },
    description: { type: String, required: true, trim: true },
    amount: { type: Number, required: true }, // paise (integer)
    paidBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    shares: [
      {
        _id: false,
        userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
        amount: { type: Number, required: true }, // paise (integer)
      },
    ],
  },
  { timestamps: true }
);

module.exports = mongoose.model('Expense', expenseSchema);
