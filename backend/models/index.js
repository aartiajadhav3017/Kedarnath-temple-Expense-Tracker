import mongoose from 'mongoose'
const { Schema, model } = mongoose
export const defaultTempleName = 'Shree Kedarnath Mahakali Mandir Jirnodhar'
export const methods = ['CASH', 'GPAY']
export const categories = ['CEMENT','SAND','BRICKS','STEEL','LABOUR','TRANSPORT','ELECTRICAL','PLUMBING','MATERIAL','OTHER']
const string = { type: String, trim: true, maxlength: 300 }
export const User = model('User', new Schema({
  email: { ...string, lowercase: true, required: true, unique: true },
  name: { ...string, required: true }, passwordHash: { type: String, required: true },
  role: { type: String, default: 'admin' }, tokenVersion: { type: Number, default: 0 }
}))
export const TempleSettings = model('TempleSettings', new Schema({
  _id: String, name: { ...string, default: defaultTempleName }, upi: string,
  qr: String, cash: { type: Number, default: 0 }, gpay: { type: Number, default: 0 },
  revision: { type: Number, default: 0 }
}))
export const Transaction = model('Transaction', new Schema({
  transactionType: { type: String, enum: ['CASH_IN','CASH_OUT'], required: true },
  date: { type: Date, required: true, index: true },
  amount: { type: Number, min: 0.01, max: 1000000000, required: true },
  receiptAmount: { type: Number, min: 0.01, max: 1000000000 },
  paymentMethod: { type: String, enum: methods, required: true },
  donorName: { ...string, required() { return this.transactionType === 'CASH_IN' } },
  villageName: { ...string, required() { return this.transactionType === 'CASH_IN' } },
  cashInType: { type: String, enum: ['DENAGI','VARGANI'], required() { return this.transactionType === 'CASH_IN' } },
  expenseCategory: { type: String, enum: categories, required() { return this.transactionType === 'CASH_OUT' } },
  paidTo: { ...string, required() { return this.transactionType === 'CASH_OUT' } },
  description: string, remark: string, billImage: String,
  createdBy: { type: Schema.Types.ObjectId, required: true }, updatedBy: Schema.Types.ObjectId
}, { timestamps: true }))
