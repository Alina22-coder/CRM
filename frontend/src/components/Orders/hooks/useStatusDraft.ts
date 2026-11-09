import { useState } from "react";
import type { IOrder } from "../../../interfaces/IOrder";

export const useStatusDraft = (order: IOrder) => {
    const [source, setSource] = useState(order);
    const [statusDraft, setStatusDraft] = useState(order.status ?? "");
    const [disagreeReason, setDisagreeReason] = useState(
        order.disagree_reason ?? "",
    );
    const [disagreeComment, setDisagreeComment] = useState(
        order.disagree_reason_comment ?? "",
    );
    const [isCustomReason, setIsCustomReason] = useState(false);

    if (
        order.status !== source.status ||
        order.disagree_reason !== source.disagree_reason ||
        order.disagree_reason_comment !== source.disagree_reason_comment
    ) {
        setSource(order);
        setStatusDraft(order.status ?? "");
        setDisagreeReason(order.disagree_reason ?? "");
        setDisagreeComment(order.disagree_reason_comment ?? "");
    }

    const statusChanged = statusDraft !== (order.status ?? "");
    const isDisagreeSelected = statusDraft === "Disagree";

    return {
        statusDraft,
        setStatusDraft,
        disagreeReason,
        setDisagreeReason,
        disagreeComment,
        setDisagreeComment,
        isCustomReason,
        setIsCustomReason,
        statusChanged,
        isDisagreeSelected,
    };
};
