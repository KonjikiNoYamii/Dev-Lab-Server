import { PrismaClient } from '@prisma/client'
import readline from 'readline'

const rl = readline.createInterface({ input: process.stdin, output: process.stdout })
const prisma = new PrismaClient()

async function ask(q) {
  return new Promise(resolve => rl.question(q, resolve))
}

async function main() {
  console.log('\n=== DevLab Academy — Set Admin User ===\n')

  const users = await prisma.user.findMany({
    select: { id: true, name: true, email: true, role: true, createdAt: true },
    orderBy: { createdAt: 'asc' },
  })

  if (users.length === 0) {
    console.log('Belum ada user. Silakan daftar dulu melalui halaman register.')
    process.exit(0)
  }

  console.log('Daftar user:\n')
  users.forEach((u, i) => {
    console.log(`  ${i + 1}. ${u.name} <${u.email}> — ${u.role}${u.role === 'admin' ? ' (admin)' : ''}`)
  })

  const answer = await ask('\nMasukkan nomor user yang ingin dijadikan admin: ')
  const idx = parseInt(answer.trim()) - 1

  if (isNaN(idx) || idx < 0 || idx >= users.length) {
    console.log('Nomor tidak valid.')
    process.exit(1)
  }

  const user = users[idx]

  if (user.role === 'admin') {
    console.log(`User "${user.name}" sudah menjadi admin.`)
  } else {
    await prisma.user.update({
      where: { id: user.id },
      data: { role: 'admin' },
    })
    console.log(`\n✅ User "${user.name}" (${user.email}) sekarang adalah ADMIN.`)
    console.log('Silakan login kembali untuk mengakses Admin Panel.\n')
  }

  await prisma.$disconnect()
  rl.close()
}

main().catch(e => {
  console.error(e)
  process.exit(1)
})
