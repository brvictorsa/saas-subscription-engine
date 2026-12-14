import 'dotenv/config';
import postgres from "@prisma/orm-postgres/runtime";
import { contractFromJson } from '@prisma/orm-postgres/static';
import contractJson from '@prisma/contract.json' with { type: 'json' };
import type { Contract } from "@prisma/contract";

const contract = contractFromJson<Contract>(contractJson);

export const prisma = postgres({
    contract,
    url: process.env.DATABASE_URL!,    
});
