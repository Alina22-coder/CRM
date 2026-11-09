import { useState, useEffect, useCallback } from "react";
import type { IOrder } from "../../../interfaces/IOrder";
import type { IComment } from "../../../interfaces/IComment";
import type { IHistory } from "../../../interfaces/IHistory";
import type { ITask } from "../../../interfaces/ITask";
import { orderService } from "../../../services/orders.service";
import { taskService } from "../../../services/task.service";

export const useExpandedOrderData = (order: IOrder, expanded: boolean) => {
    const orderId = order._id;
    const [comments, setComments] = useState<IComment[]>([]);
    const [history, setHistory] = useState<IHistory[]>([]);
    const [tasks, setTasks] = useState<ITask[]>([]);

    const loadHistory = useCallback(() => {
        return orderService.getHistoryByOrderId(orderId).then((res) => {
            setHistory(res.data ?? []);
        });
    }, [orderId]);

    const loadTasks = useCallback(() => {
        return taskService.getAllTasksByOrderId(orderId).then((res) => {
            setTasks(res.data ?? []);
        });
    }, [orderId]);

    useEffect(() => {
        if (!expanded) return;
        orderService.getOrderById(orderId).then((res) => {
            setComments(res.data.comments ?? []);
        });
        loadHistory();
        loadTasks();
    }, [expanded, order, orderId, loadHistory, loadTasks]);

    return {
        comments,
        setComments,
        history,
        loadHistory,
        tasks,
        setTasks,
        loadTasks,
    };
};
