// import { db } from "@prisma/db";
import { prisma } from '@infrastructure/database/prisma/prisma-client'; 
import { describe, it, expect } from "vitest";
 
describe('Prisma PostgreSQL Connection', () => {
    it('should successfully connect and execute a raw query on PostgreSQL', async () => {
        
        const queryConnect = prisma.raw
            .sql`SELECT 1 as connected`
            .returnsRow({ connected: "pg/int8number@1" })
            .build()
        
        const result = await prisma.query(queryConnect);
        
        expect(result).toBeDefined();
        expect(result).toHaveLength(1);
        expect(result[0].connected).toBe(1);
    });
});