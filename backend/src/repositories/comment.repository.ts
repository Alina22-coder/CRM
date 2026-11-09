import IComment, { ICommentDto } from "../interfaces/IComment";
import { CommentModel } from "../models/comment.model";

class CommentRepository {
    public async createCommentToOrderById(
        data: ICommentDto,
    ): Promise<IComment> {
        const comment = await CommentModel.create(data);
        return comment.populate("_userId", "name surname");
    }

    public getAllCommentsByOrderId(orderId: string): Promise<IComment[]> {
        return CommentModel.find({ _orderId: orderId }).populate(
            "_userId",
            "name surname",
        );
    }

    public hasAnyComment(orderId: string): Promise<boolean> {
        return CommentModel.exists({ _orderId: orderId }).then(Boolean);
    }
}

export const commentRepository = new CommentRepository();
