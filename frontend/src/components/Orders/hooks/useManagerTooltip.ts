import { useState } from "react";
import type { IOrderManager } from "../../../interfaces/IOrder";
import type { IStatistic } from "../../../interfaces/IStatistic";
import type { IUser } from "../../../interfaces/IUser";
import userService from "../../../services/users.service";
import RoleEnum from "../../../enums/role.enum";

type ManagerInfo = {
    _id: string;
    name: string;
    surname: string;
    email: string;
    is_active: boolean;
    last_login: Date | null;
};

export const useManagerTooltip = (
    manager: IOrderManager | null | undefined,
    currentUser: IUser | null | undefined,
) => {
    const managerId = manager?._id;

    const canViewDetails =
        !!currentUser &&
        !!managerId &&
        (currentUser.role === RoleEnum.Admin || currentUser._id === managerId);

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
        if (!canViewDetails || info) return;

        userService
            .getUserById(managerId!)
            .then((res) => {
                const found = res.data;
                if (found) {
                    setInfo(found);
                    return userService.getStatisticByManager(found._id);
                }
            })
            .then((res) => res && setStat(res.data))
            .catch(() => {
                setInfo(null);
                setStat(null);
            });
    };

    const hide = () => setVisible(false);

    return { visible, info, stat, canViewDetails, show, hide };
};
