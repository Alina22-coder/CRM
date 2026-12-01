import StatusCodes from "../enums/status-codes.enum";
import ApiError from "../errors/api.error";
import IOrder from "../interfaces/IOrder";
import IUser from "../interfaces/IUser";
import { getManagerId } from "./getManagerId";

export const assertOrderAccess = (order: IOrder, user: IUser): { isFree: boolean } => {
    const orderManagerId = getManagerId(order.manager);
    const userId = String(user._id);

    if (orderManagerId && orderManagerId !== userId) {
        throw new ApiError(
            "You can only act on your own orders",
            StatusCodes.FORBIDDEN,
        );
    }

    return { isFree: !orderManagerId };
};
