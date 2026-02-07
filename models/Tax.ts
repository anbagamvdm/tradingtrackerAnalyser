import mongoose from 'mongoose';

const TaxSchema = new mongoose.Schema({
  amount: {
    type: Number,
    required: [true, 'Please provide a tax amount'],
  },
  date: {
    type: Date,
    default: Date.now,
  },
});

export default mongoose.models.Tax || mongoose.model('Tax', TaxSchema);
