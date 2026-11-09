import Status from "../enums/status.enum";

export const isNewStatus = (status: unknown): boolean =>
    status == null || status === "" || status === Status.NEW;
