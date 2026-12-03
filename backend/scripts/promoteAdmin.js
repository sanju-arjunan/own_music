import 'dotenv/config'
import mongoose from 'mongoose'
import connectDB from '../config/db.js'
import User from '../models/User.js'

const email = process.argv[2]?.trim().toLowerCase()

if (!email) {
  console.error('Usage: npm run promote-admin -- user@example.com')
  process.exitCode = 1
} else {
  try {
    await connectDB()

    const user = await User.findOneAndUpdate(
      { email },
      { $set: { role: 'admin' } },
      { new: true, runValidators: true },
    ).select('email role')

    if (!user) {
      console.error(`No account found for ${email}. Register that account first.`)
      process.exitCode = 1
    } else {
      console.log(`Administrator role granted to ${user.email}.`)
    }
  } catch (error) {
    console.error('Unable to grant administrator role:', error.message)
    process.exitCode = 1
  } finally {
    await mongoose.disconnect()
  }
}
