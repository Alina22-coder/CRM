import fs from "fs";
import path from "path";
import mongoose from "mongoose";
import connectDB from "../config/db";
import { OrderModel } from "../models/order.model";
import { logger } from "../config/logger";

type DumpOrder = Record<string, unknown> & {
    email?: string | null;
    created_at?: string | Date | null;
};

const ENUM_FIELDS = ["course", "course_type", "course_format", "status"];

const normalizeEnums = (order: DumpOrder): DumpOrder => {
    const normalized = { ...order };
    for (const field of ENUM_FIELDS) {
        if (normalized[field] === "") normalized[field] = null;
    }
    return normalized;
};

const seedOrders = async () => {
    await connectDB();

    const dumpPath = path.resolve(__dirname, "../../../dump/orders.dump");
    const raw = fs.readFileSync(dumpPath, "utf-8");

    const match = raw.match(/db\.orders\.insertMany\((\[[\s\S]*\])\)/);
    if (!match) {
        logger.error("orders.seed: could not parse dump file");
        process.exit(1);
    }

    const dumpOrders: DumpOrder[] = (JSON.parse(match[1]) as DumpOrder[]).map(
        (order) =>
            normalizeEnums({
                ...order,
                created_at: order.created_at
                    ? new Date(order.created_at)
                    : order.created_at,
            }),
    );

    const existingEmails = await OrderModel.distinct("email");
    const existingSet = new Set(existingEmails.filter(Boolean));

    const toInsert =
        existingSet.size === 0
            ? dumpOrders
            : dumpOrders.filter((o) => o.email && !existingSet.has(o.email));

    if (toInsert.length === 0) {
        logger.info("orders.seed: nothing to insert, all orders already exist");
        await mongoose.disconnect();
        process.exit(0);
    }

    let inserted = 0;
    try {
        const result = await OrderModel.insertMany(toInsert, {
            ordered: false,
        });
        inserted = result.length;
    } catch (err) {
        const bulkErr = err as {
            insertedDocs?: unknown[];
            writeErrors?: { errmsg?: string }[];
        };
        inserted = bulkErr.insertedDocs?.length ?? 0;
        const failed = toInsert.length - inserted;
        logger.error(
            `orders.seed: ${failed} of ${toInsert.length} orders failed to insert`,
        );
        const sample = bulkErr.writeErrors?.[0]?.errmsg;
        if (sample) logger.error(`orders.seed: first error: ${sample}`);
    }

    if (inserted < toInsert.length) {
        logger.warn(
            `orders.seed: inserted ${inserted} of ${toInsert.length} orders (${toInsert.length - inserted} lost)`,
        );
    } else {
        logger.info(`orders.seed: inserted ${inserted} orders`);
    }

    await mongoose.disconnect();
    process.exit(inserted < toInsert.length ? 1 : 0);
};

seedOrders();
