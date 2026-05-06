/**
 * Run this script once to fix demo account passwords in the database.
 * Usage: node fix-passwords.js
 *
 * Make sure server/.env has the correct DB credentials first.
 */

const path = require('path')
const { createRequire } = require('module')

const serverRequire = createRequire(path.join(__dirname, 'server', 'package.json'))
const dotenv = serverRequire('dotenv')
const bcrypt = serverRequire('bcryptjs')
const mysql = serverRequire('mysql2/promise')

dotenv.config({ path: path.join(__dirname, 'server', '.env') })

async function fixPasswords() {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'shopping_cart',
  })

  const password = 'Password@123'
  const hash = await bcrypt.hash(password, 10)
  console.log('Generated hash:', hash)

  const emails = [
    'admin@shopmart.com',
    'rahul@techmart.com',
    'priya@fashionhub.com',
    'arjun@sportzone.com',
    'ananya@gmail.com',
    'deepak@gmail.com',
    'meera@gmail.com',
  ]

  for (const email of emails) {
    await conn.query('UPDATE users SET password_hash = ? WHERE email = ?', [hash, email])
    console.log(`Updated: ${email}`)
  }

  console.log('\nAll demo account passwords set to: Password@123')
  await conn.end()
}

fixPasswords().catch(err => {
  console.error('Error:', err.message)
  process.exit(1)
})
