import { useState } from "react";
import type { IOrderManager } from "../../../interfaces/IOrder";
import type { IStatistic } from "../../../interfaces/IStatistic";
import userService from "../../../services/users.service";

type ManagerInfo = {
    _id: string;
    name: string;
    surname: string;
    email: string;
    is_active: boolean;
    last_login: Date | null;
};

export const useManagerTooltip = (manager: IOrderManager | null | undefined) => {
    const managerId = manager?._id;

    const [visible, setVisible] = useState(false);
    const [info, setInfo] = useState<ManagerInfo | null>(null);
    const [stat, setStat] = useState<IStatistic | null>(null);
    const [loadedManagerId, setLoadedManagerId] = useState(managerId);

    if (managerId !== loadedManagerId) {
        setLoadedManagerId(managerId);
        setInfo(null);
        setStat(null);
    }

    const show = () => {
        setVisible(true);
        if (!managerId || info) return;

        userService
            .getUserById(managerId)
            .then((res) => {
                const found = res.data;
                if (found) {
                    setInfo(found);
                    return userService.getStatisticByManager(found._id);
                }
            })
            .then((res) => res && setStat(res.data));
    };

    const hide = () => setVisible(false);

    return { visible, info, stat, show, hide };
};
