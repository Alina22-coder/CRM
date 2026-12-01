import StatusCodes from "../enums/status-codes.enum";
import ApiError from "../errors/api.error";
import IComment from "../interfaces/IComment";
import IOrder from "../interfaces/IOrder";
import Status from "../enums/status.enum";
import { commentRepository } from "../repositories/comment.repository";
import { orderRepository } from "../repositories/order.repository";
import { userRepository } from "../repositories/user.repository";
import { assertOrderAccess } from "../helpers/assertOrderAccess";
import { resolveOrderStatusUpdate } from "../helpers/resolveOrderStatusUpdate";
import { persistOrderClaimOrUpdate } from "../helpers/persistOrderClaimOrUpdate";
import { getManagerId } from "../helpers/getManagerId";
import { historyService } from "./history.service";
import { telegramService } from "./telegram.service";
import { notificationService } from "./notification.service";
import NotificationEvent from "../enums/notification-event.enum";

type StatusUpdate = Pick<
    IOrder,
    "status" | "disagree_reason" | "disagree_reason_comment"
>;

class CommentService {
    public async createCommentToOrderById(
        orderId: string,
        userId: string,
        text: string,
        statusUpdate?: Partial<StatusUpdate>,
    ): Promise<IComment> {
        const order = await orderRepository.getOrderById(orderId);
        if (!order) {
            throw new ApiError("Order not found", StatusCodes.NOT_FOUND);
        }

        const user = await userRepository.getUserById(userId);
        if (!user) {
            throw new ApiError("User not found", StatusCodes.NOT_FOUND);
        }

        const { isFree } = assertOrderAccess(order, user);

        const statusProvided = !!statusUpdate?.status;
        const { fields: statusFields, releaseToNew } = resolveOrderStatusUpdate(
            order,
            {
                statusProvided,
                status: statusUpdate?.status,
                disagree_reason: statusUpdate?.disagree_reason,
                disagree_reason_comment: statusUpdate?.disagree_reason_comment,
                resultingSum: order.sum,
                resultingAlreadyPaid: order.already_paid,
            },
        );

        const update: Partial<IOrder> = { ...statusFields };

        if (releaseToNew) {
            update.manager = null;
        } else if (isFree) {
            update.manager = userId;

            if (update.status === undefined) {
                update.status = Status.IN_WORK;
                update.status_updated_at = new Date();
                update.is_overdue = false;
            }
        }

        if (Object.keys(update).length) {
            await persistOrderClaimOrUpdate(
                orderId,
                userId,
                update,
                isFree,
            );
            await historyService.logOrderChanges(
                orderId,
                userId,
                order.toObject(),
                update,
            );
        }

        const comment = await commentRepository.createCommentToOrderById({
            text,
            _orderId: orderId,
            _userId: userId,
        });

        await historyService.logCommentAdded(orderId, userId);

        const managerId = getManagerId(update.manager ?? order.manager);
        const statusChanged = update.status && update.status !== order.status;
        const notificationText = statusChanged
            ? `Order status for ${order.name} ${order.surname}: ${order.status} → ${update.status}`
            : `New comment on order ${order.name} ${order.surname}`;
        const notificationEvent = statusChanged
            ? NotificationEvent.STATUS_CHANGE
            : NotificationEvent.COMMENT_ADDED;

        if (managerId && managerId !== String(user._id)) {
            await telegramService.notifyManagerById(
                managerId,
                notificationEvent,
                notificationText,
            );
            await notificationService.notifyManagerById(
                managerId,
                notificationEvent,
                notificationText,
                orderId,
            );
        }

        await telegramService.notifyAdmins(
            notificationEvent,
            notificationText,
            userId,
        );
        await notificationService.notifyAdmins(
            notificationEvent,
            notificationText,
            userId,
            orderId,
        );

        return comment;
    }
}

export const commentService = new CommentService();
