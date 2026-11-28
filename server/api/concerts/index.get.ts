import { desc } from 'drizzle-orm'
import { db, schema } from 'hub:db'

export default defineEventHandler(async () => {
  return await db
    .select()
    .from(schema.concerts)
    .orderBy(desc(schema.concerts.concert_date), desc(schema.concerts.id))
})
