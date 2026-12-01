import ApiError from "../errors/api.error";
import StatusCodes from "../enums/status-codes.enum";
import ITask from "../interfaces/ITask";
import { taskRepository } from "../repositories/task.repository";
import { orderRepository } from "../repositories/order.repository";
import { userRepository } from "../repositories/user.repository";
import { assertOrderAccess } from "../helpers/assertOrderAccess";
import { telegramService } from "./telegram.service";
import { notificationService } from "./notification.service";
import NotificationEvent from "../enums/notification-event.enum";
import Status from "../enums/status.enum";

class TaskService {
    public async createTask(
        orderId: string,
        userId: string,
        assigneeId: string,
        title: string,
        dueDate: string,
    ): Promise<ITask> {
        const order = await orderRepository.getOrderById(orderId);

        if (!order) {
            throw new ApiError("Order not found", StatusCodes.NOT_FOUND);
        }

        const user = await userRepository.getUserById(userId);

        if (!user) {
            throw new ApiError("User not found", StatusCodes.NOT_FOUND);
        }

        assertOrderAccess(order, user);

        return taskRepository.createTask({
            title,
            order: orderId,
            assignee: assigneeId,
            dueDate: new Date(dueDate),
            statusAtCreation: order.status || Status.NEW,
        });
    }

    public getAllTasksByOrderId(orderId: string) {
        return taskRepository.getAllTasksByOrderId(orderId);
    }

    public getMyTasks(userId: string) {
        return taskRepository.getAllTasksByAssigneeId(userId);
    }

    public async markDone(taskId: string, userId: string) {
        const task = await taskRepository.getById(taskId);

        if (!task) {
            throw new ApiError("Task not found", StatusCodes.NOT_FOUND);
        }

        const order = await orderRepository.getOrderById(task.order.toString());

        if (!order) {
            throw new ApiError("Order not found", StatusCodes.NOT_FOUND);
        }

        const user = await userRepository.getUserById(userId);

        if (!user) {
            throw new ApiError("User not found", StatusCodes.NOT_FOUND);
        }

        assertOrderAccess(order, user);

        const updated = await taskRepository.markDone(taskId);

        if (!updated) {
            throw new ApiError("Task not found", StatusCodes.NOT_FOUND);
        }

        return updated;
    }

    public async checkDueReminders(now: Date): Promise<void> {
        const dueTasks = await taskRepository.getDueUnremindedTasks(now);

        for (const task of dueTasks) {
            const order = task.order as unknown as {
                _id: string;
                name: string;
                surname: string;
                status: string | null;
            };
            const assignee = task.assignee as unknown as { _id: string };

            const currentStatus = order.status || Status.NEW;

            if (currentStatus === task.statusAtCreation) {
                const text = `Reminder: task "${task.title}" for order ${order.name} ${order.surname} is due, and the order status hasn't changed.`;

                await telegramService.notify(
                    assignee._id,
                    NotificationEvent.TASK_REMINDER,
                    text,
                );
                await notificationService.notify(
                    assignee._id,
                    NotificationEvent.TASK_REMINDER,
                    text,
                    order._id,
                );
            }

            await taskRepository.markReminderSent(task._id.toString());
        }
    }
}

export const taskService = new TaskService();
