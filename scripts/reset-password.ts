import "dotenv/config"
import { prisma } from "../src/db.js"
import bcrypt from "bcryptjs"

async function main() {
  const email = process.argv[2]
  const password = process.argv[3]
  if (!email || !password) {
    console.log("Usage: npx tsx scripts/reset-password.ts <email> <new-password>")
    process.exit(1)
  }

  const hash = bcrypt.hashSync(password, 12)
  const user = await prisma.user.update({
    where: { email },
    data: { password: hash },
  })
  console.log(`✅ Password reset for ${user.name} (${user.email})`)
  await prisma.$disconnect()
}

main().catch(e => { console.error(e); process.exit(1) })
