import StatusCodes from "../enums/status-codes.enum";
import ApiError from "../errors/api.error";
import IOrder from "../interfaces/IOrder";
import { orderRepository } from "../repositories/order.repository";
import { getManagerId } from "./getManagerId";

export const persistOrderClaimOrUpdate = async (
    orderId: string,
    userId: string,
    updatedFields: Partial<IOrder>,
    isFree: boolean,
): Promise<IOrder | null> => {
    const releasing = updatedFields.manager === null;

    if (isFree && !releasing) {
        const rest: Partial<IOrder> = { ...updatedFields };
        delete rest.manager;

        const claimed = await orderRepository.claimOrder(orderId, userId, rest);

        if (claimed) {
            return claimed;
        }

        const fresh = await orderRepository.getOrderById(orderId);
        if (fresh && getManagerId(fresh.manager) !== userId) {
            throw new ApiError(
                "This order was just taken by another manager",
                StatusCodes.CONFLICT,
            );
        }
    }

    return orderRepository.updateOrderById(orderId, updatedFields);
};
