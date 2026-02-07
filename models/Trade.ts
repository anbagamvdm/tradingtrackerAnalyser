import mongoose from 'mongoose';

const TradeSchema = new mongoose.Schema({
  index: {
    type: String,
    required: [true, 'Index is required'],
    enum: ['NIFTY', 'BANKNIFTY', 'SENSEX'],
  },
  date: {
    type: Date,
    required: [true, 'Date is required'],
  },
  entryPrice: {
    type: Number,
    required: [true, 'Entry Price is required'],
  },
  exitPrice: {
    type: Number,
    required: [true, 'Exit Price is required'],
  },
  quantity: {
    type: Number,
    required: [true, 'Quantity is required'],
  },
  isExpiry: {
    type: Boolean,
    default: false,
  },
  entryTime: {
    type: String,
    required: [true, 'Entry Time is required'],
  },
  exitTime: {
    type: String,
    required: [true, 'Exit Time is required'],
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

export default mongoose.models.Trade || mongoose.model('Trade', TradeSchema);
