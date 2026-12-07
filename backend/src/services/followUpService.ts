import { prisma } from '../lib/prisma'

const TERMINAL_OUTREACH_STATUSES = ['Replied', 'Completed', 'Archived']

export async function generateFollowUpsForUser(userId: string) {
  const outreachList = await prisma.outreach.findMany({
    where: {
      userId,
      status: { notIn: TERMINAL_OUTREACH_STATUSES },
    },
    include: {
      founder: { include: { startup: true } },
      followUps: true,
    },
  })

  const profile = await prisma.userProfile.findUnique({ where: { userId } })
  const senderName = profile?.fullName || 'Candidate'
  const created: any[] = []

  for (const item of outreachList) {
    // Only suggest follow-ups for records that are Test sent, Contacted (manual), or Follow-up needed
    if (!['Test sent', 'Contacted (manual only)', 'Follow-up needed', 'Ready for review'].includes(item.status)) {
      continue
    }

    const existingDays = new Set(item.followUps.map((f) => f.cadenceDay))
    const cadences = [7, 14, 21]

    for (const day of cadences) {
      if (existingDays.has(day)) continue
      const firstName = item.founder.name.split(' ')[0]
      const dueDate = new Date((item.lastContactedAt || item.createdAt).getTime() + day * 86400000)

      const subject =
        day === 7
          ? `Following up: ${item.founder.startup.name} — quick note`
          : day === 14
            ? `Circling back on ${item.founder.startup.name}`
            : `Final follow-up — ${senderName} / ${item.founder.startup.name}`

      const body =
        day === 7
          ? `Hi ${firstName},\n\nJust floating this back up in case it got buried during a busy week. Would still value a brief 10-minute chat to learn about ${item.founder.startup.name}'s engineering work.\n\nBest,\n${senderName}`
          : day === 14
            ? `Hi ${firstName},\n\nWanted to share a quick follow-up—I’ve been following ${item.founder.startup.name}’s progress in ${item.founder.startup.industry} and remain keen to connect briefly if you have time.\n\nBest,\n${senderName}`
            : `Hi ${firstName},\n\nI’ll keep this brief as my last follow-up—if now isn’t the right time, completely understand. Wishing you and the ${item.founder.startup.name} team a great quarter ahead!\n\nBest,\n${senderName}`

      const fu = await prisma.followUp.create({
        data: {
          userId,
          outreachId: item.id,
          founderId: item.founderId,
          cadenceDay: day,
          dueDate,
          suggestedSubject: subject,
          suggestedBody: body,
          status: 'Pending',
        },
      })
      created.push(fu)
      break // Generate the next upcoming cadence step per outreach
    }
  }

  return created
}
