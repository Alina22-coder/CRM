import { useState, useCallback } from "react";
import type { IOrder } from "../../../interfaces/IOrder";
import { orderService } from "../../../services/orders.service";

export const useOrderState = (order: IOrder) => {
    const [currentOrder, setCurrentOrder] = useState(order);
    const [syncedOrder, setSyncedOrder] = useState(order);

    if (order !== syncedOrder) {
        setSyncedOrder(order);
        setCurrentOrder(order);
    }

    const refreshOrder = useCallback(() => {
        return orderService.getOrderById(order._id).then((res) => {
            setCurrentOrder(res.data);
            return res.data;
        });
    }, [order._id]);

    return { currentOrder, setCurrentOrder, refreshOrder };
};
