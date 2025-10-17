import express from "express";
import { CommentModel } from "../models/comment.model.mjs";
import { PostModel } from "../models/post.model.mjs";
import { UserModel } from "../models/user.model.mjs";
import jwt from "jsonwebtoken";
import { nanoid } from "nanoid";

const router = express.Router();


router.get("/:postId/comments", async (req, res) => {
  const { postId } = req.params;

  try {
    
    const post = await PostModel.findById(postId);
    if (!post) {
      return res.status(404).send({ message: "Post not found!" });
    }

   
    const comments = await CommentModel.find({ postId }).populate("createdBy");
    return res.send(comments);
  } catch (error) {
    console.error(error);
    return res.status(500).send({ message: "Failed to get comments" });
  }
});


router.post("/:postId/comments", async (req, res) => {
  const { postId } = req.params;
  const { text } = req.body;

  if (!text) {
    return res.status(400).send({ message: "Comment text required!" });
  }

  const authorization = req.headers.authorization;
  if (!authorization) {
    return res.status(401).send({ message: "You are not authenticated" });
  }

  const token = authorization.split(" ")[1];

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const user = await UserModel.findById(payload.id);
    if (!user) {
      return res.status(403).send({ message: "Session user not found!" });
    }

    const post = await PostModel.findById(postId);
    if (!post) {
      return res.status(404).send({ message: "Post not found!" });
    }

    const comment = await CommentModel.create({
      _id: nanoid(),
      postId,
      createdBy: user._id,
      text,
    });

    return res.send({ message: "Comment added successfully", body: comment });
  } catch (error) {
    console.error(error);
    return res.status(401).send({ message: "Invalid token or server error" });
  }
});


router.delete("/:id", async (req, res) => {
  const { id } = req.params;

  const authorization = req.headers.authorization;
  if (!authorization) {
    return res.status(401).send({ message: "You are not authenticated" });
  }

  const token = authorization.split(" ")[1];

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const user = await UserModel.findById(payload.id);

    const comment = await CommentModel.findById(id);
    if (!comment) {
      return res.status(404).send({ message: "Comment not found!" });
    }


    if (comment.createdBy.toString() !== user._id.toString()) {
      return res.status(403).send({ message: "You can delete only your own comment" });
    }

    await CommentModel.deleteOne({ _id: id });
    return res.send({ message: "Comment deleted successfully" });
  } catch (error) {
    console.error(error);
    return res.status(401).send({ message: "Invalid token or server error" });
  }
});

export default router;
