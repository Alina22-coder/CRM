import mongoose from "mongoose";
import IOrder from "../interfaces/IOrder";
import Course from "../enums/course.enum";
import CourseFormat from "../enums/course-format.enum";
import CourseType from "../enums/course-type.enum";
import Status from "../enums/status.enum";

const Schema = mongoose.Schema;

const orderSchema = new Schema({
    name: {
        type: String,
    },
    surname: {
        type: String,
    },
    email: {
        type: String,
    },
    phone: {
        type: String,
    },
    age: {
        type: Number,
    },
    course: {
        type: String,
        enum: Course,
    },
    course_format: {
        type: String,
        enum: CourseFormat,
    },
    course_type: {
        type: String,
        enum: CourseType,
    },
    sum: {
        type: Number,
    },
    already_paid: {
        type: Number,
    },
    created_at: {
        type: Date,
    },
    utm: {
        type: String,
    },
    msg: {
        type: String,
    },
    status: {
        type: String,
        enum: Status,
    },
    status_updated_at: {
        type: Date,
        default: null,
    },
    is_overdue: {
        type: Boolean,
        default: false,
    },
    disagree_reason: {
        type: String,
        default: null,
    },
    disagree_reason_comment: {
        type: String,
        default: null,
    },
    disagree_at: {
        type: Date,
        default: null,
    },
    manager: {
        type: Schema.Types.ObjectId,
        ref: "user",
        default: null,
    },
    group: {
        type: String,
        default: null,
    },
    tags: {
        type: [String],
        default: [],
    },
});

orderSchema.index({ created_at: -1 });

orderSchema.index({ status: 1, created_at: -1 });

orderSchema.index({ manager: 1, status: 1 });

orderSchema.index({ email: 1 }, { sparse: true });

orderSchema.index({ is_overdue: 1 });

export const OrderModel = mongoose.model<IOrder>("order", orderSchema);
