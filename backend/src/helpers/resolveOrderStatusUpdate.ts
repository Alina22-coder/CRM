import StatusCodes from "../enums/status-codes.enum";
import ApiError from "../errors/api.error";
import IOrder from "../interfaces/IOrder";
import Status from "../enums/status.enum";
import { isNewStatus } from "./isNewStatus";

export type StatusIntent = {
    statusProvided: boolean;
    status?: string | null;
    disagree_reason?: string | null;
    disagree_reason_comment?: string | null;
    resultingSum: number;
    resultingAlreadyPaid: number;
};

export const resolveOrderStatusUpdate = (
    order: IOrder,
    intent: StatusIntent,
): { fields: Partial<IOrder>; releaseToNew: boolean } => {
    const fields: Partial<IOrder> = {};

    const settingNew = intent.statusProvided && isNewStatus(intent.status);

    if (settingNew) {
        fields.status = Status.NEW;
        fields.status_updated_at = new Date();
        fields.is_overdue = false;
        fields.disagree_reason = null;
        fields.disagree_reason_comment = null;
        fields.disagree_at = null;
        return { fields, releaseToNew: true };
    }

    if (
        !intent.statusProvided &&
        intent.resultingSum > 0 &&
        intent.resultingAlreadyPaid >= intent.resultingSum &&
        order.status !== Status.AGREE
    ) {
        fields.status = Status.AGREE;
    } else if (intent.statusProvided && intent.status) {
        fields.status = intent.status;
    }

    const nextStatus = fields.status;
    const statusChanging = !!nextStatus && nextStatus !== order.status;

    if (!statusChanging) {
        if (order.is_overdue) {
            fields.is_overdue = false;
        }
        return { fields, releaseToNew: false };
    }

    fields.status_updated_at = new Date();
    fields.is_overdue = false;

    if (nextStatus === Status.DISAGREE) {
        const reason =
            intent.disagree_reason ?? order.disagree_reason ?? null;

        if (!reason) {
            throw new ApiError(
                "Disagree reason is required when status is Disagree",
                StatusCodes.BAD_REQUEST,
            );
        }

        fields.disagree_reason = reason;
        fields.disagree_reason_comment =
            intent.disagree_reason_comment ??
            order.disagree_reason_comment ??
            null;
        fields.disagree_at = new Date();
    } else {
        fields.disagree_reason = null;
        fields.disagree_reason_comment = null;
        fields.disagree_at = null;
    }

    return { fields, releaseToNew: false };
};
