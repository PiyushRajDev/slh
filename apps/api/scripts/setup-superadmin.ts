/**
 * Creates a super admin, or promotes an existing user to one.
 *
 *   SUPERADMIN_EMAIL=you@example.com SUPERADMIN_PASSWORD=... \
 *     npx tsx --env-file=.env scripts/setup-superadmin.ts
 */
import { PrismaPg } from "@prisma/adapter-pg";
import * as bcrypt from "bcrypt";
import { Pool } from "pg";
import { PrismaClient, Role } from "../../../packages/database/src/generated/client";

function required(name: string): string {
    const value = process.env[name];
    if (!value) throw new Error(`${name} is not set`);
    return value;
}

async function main() {
    const email = required("SUPERADMIN_EMAIL");
    const password = required("SUPERADMIN_PASSWORD");
    if (password.length < 12) {
        throw new Error("SUPERADMIN_PASSWORD must be at least 12 characters");
    }

    const pool = new Pool({ connectionString: required("DATABASE_URL") });
    const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });

    try {
        const passwordHash = await bcrypt.hash(password, 10);
        await prisma.user.upsert({
            where: { email },
            update: { role: Role.SUPER_ADMIN, passwordHash },
            create: { email, passwordHash, role: Role.SUPER_ADMIN },
        });
        console.log(`${email} is now a super admin`);
    } finally {
        await prisma.$disconnect();
        await pool.end();
    }
}

main().catch(error => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
});
