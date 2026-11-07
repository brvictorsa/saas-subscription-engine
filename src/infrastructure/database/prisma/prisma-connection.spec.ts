import { db } from "@prisma/db";
import { describe, it, expect } from "vitest";
 
describe('Prisma PostgreSQL Connection', () => {
    it('should successfully connect and execute a raw query on PostgreSQL', async () => {
        
        const queryConnect = db.raw
            .sql`SELECT 1 as connected`
            .returnsRow({ connected: "pg/int8number@1" })
            .build()
        
        const result = await db.query(queryConnect);
        
        expect(result).toBeDefined();
        expect(result).toHaveLength(1);
        expect(result[0].connected).toBe(1);
    });
});