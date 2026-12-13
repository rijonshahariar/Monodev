import { Request, Response } from "express";

import prisma from "../lib/prisma.js";
import {
    OPENROUTER_MODEL,
    OPENROUTER_REASONING,
    createOpenRouterChatCompletion,
} from "../config/openai.js";
import { extractHtmlDocument } from "../utils/html.js";

// To make revisions
export const makeRevision = async (req: Request, res: Response) => {
    const userId = req.userId;

    try {
        if (!userId) {
            return res.status(401).json({ message: "Unauthorized" });
        }

        const { projectId } = req.params;
        const { message } = req.body;

        const user = await prisma.user.findUnique({
            where: {
                id: userId,
            },
        });

        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        if (user.credits < 5) {
            return res
                .status(403)
                .json({ message: "Add more credits to make changes" });
        }

        if (!message || message.trim() === "") {
            return res
                .status(400)
                .json({ message: "Please enter a valid prompt" });
        }

        const currentProject = await prisma.websiteProject.findUnique({
            where: {
                id: projectId,
                userId,
            },
            include: {
                versions: true,
            },
        });

        if (!currentProject) {
            return res.status(404).json({ message: "Project not found" });
        }

        await prisma.conversation.create({
            data: {
                role: "user",
                content: message,
                projectId,
            },
        });

        await prisma.user.update({
            where: {
                id: userId,
            },
            data: {
                credits: {
                    decrement: 5,
                },
            },
        });

        // Enhance user prompt
        const promptEnhanceResponse = await createOpenRouterChatCompletion({
            model: OPENROUTER_MODEL,
            reasoning: OPENROUTER_REASONING,
            messages: [
                {
                    role: "system",
                    content: `
                    You are a prompt enhancement specialist. The user wants to make changes to their website. Enhance their request to be more specific and actionable for a web developer.

                    Enhance this by:
                    1. Being specific about what elements to change
                    2. Mentioning design details (colors, spacing, sizes)
                    3. Clarifying the desired outcome
                    4. Using clear technical terms

                    Return ONLY the enhanced request, nothing else. Keep it concise (1-2 sentences).`,
                },
                {
                    role: "user",
                    content: `User's request: "${message}"`,
                },
            ],
        });

        const enhancedPrompt =
            promptEnhanceResponse.choices[0].message.content || message;

        await prisma.conversation.create({
            data: {
                role: "assistant",
                content: `I have enhanced your prompt to:\n\n"${enhancedPrompt}"`,
                projectId,
            },
        });

        await prisma.conversation.create({
            data: {
                role: "assistant",
                content: "Now making changes to your website...",
                projectId,
            },
        });

        // Generate website code
        const codeGenerationResponse = await createOpenRouterChatCompletion({
            model: OPENROUTER_MODEL,
            reasoning: OPENROUTER_REASONING,
            messages: [
                {
                    role: "system",
                    content: `
                    You are an expert web developer. 

                    CRITICAL REQUIREMENTS:
                    - Return ONLY the complete updated HTML code with the requested changes.
                    - Use Tailwind CSS for ALL styling (NO custom CSS).
                    - Use Tailwind utility classes for all styling changes.
                    - Include all JavaScript in <script> tags before closing </body>
                    - Make sure it's a complete, standalone HTML document with Tailwind CSS
                    - Return the HTML Code Only, nothing else and no extra texts at the beginning or end.
                    - Do not include any explanations or additional text.
                    Apply the requested changes while maintaining the Tailwind CSS styling approach.`,
                },
                {
                    role: "user",
                    content: `
                    Here is the current website code: "${currentProject.current_code}", The user want these changes: "${enhancedPrompt}"`,
                },
            ],
        });

        const code = codeGenerationResponse.choices[0].message.content || "";
        const htmlCode = extractHtmlDocument(code);

        if (!htmlCode) {
            await prisma.conversation.create({
                data: {
                    role: "assistant",
                    content: "Unable to generate valid HTML, please try again.",
                    projectId,
                },
            });

            await prisma.user.update({
                where: {
                    id: userId,
                },
                data: {
                    credits: {
                        increment: 5,
                    },
                },
            });

            return res
                .status(502)
                .json({ message: "Unable to generate valid HTML" });
        }

        const version = await prisma.version.create({
            data: {
                code: htmlCode,
                description: "Changes made",
                projectId,
            },
        });

        await prisma.conversation.create({
            data: {
                role: "assistant",
                content:
                    "I have made changes to your website! You can now preview it.",
                projectId,
            },
        });

        await prisma.websiteProject.update({
            where: {
                id: projectId,
            },
            data: {
                current_code: htmlCode,
                current_version_index: version.id,
            },
        });

        res.json({ message: "Changes made successfully" });
    } catch (error: any) {
        await prisma.user.update({
            where: {
                id: userId,
            },
            data: {
                credits: {
                    increment: 5,
                },
            },
        });

        console.error(
            "Error in makeRevision controller",
            error.message || error.code
        );

        return res.status(500).json({ message: error.message || error.code });
    }
};

// Rollback to specific version
export const rollbackToVersion = async (req: Request, res: Response) => {
    try {
        const userId = req.userId;
        if (!userId) {
            return res.status(401).json({ message: "Unauthorized" });
        }

        const { projectId, versionId } = req.params;
        if (!projectId || !versionId) {
            return res
                .status(400)
                .json({ message: "Missing project ID or version ID" });
        }

        const project = await prisma.websiteProject.findUnique({
            where: {
                id: projectId,
                userId,
            },
            include: {
                versions: true,
            },
        });

        if (!project) {
            return res.status(404).json({ message: "Project not found" });
        }

        const version = project.versions.find(
            (version) => version.id === versionId
        );

        if (!version) {
            return res.status(404).json({ message: "Version not found" });
        }

        await prisma.websiteProject.update({
            where: {
                id: projectId,
                userId,
            },
            data: {
                current_code: version.code,
                current_version_index: version.id,
            },
        });

        await prisma.conversation.create({
            data: {
                role: "assistant",
                content:
                    "I have rolled back your website to the specified version. You can now preview it.",
                projectId,
            },
        });

        res.json({ message: "Version rolled back successfully" });
    } catch (error: any) {
        console.error(
            "Error in rollbackToVersion controller",
            error.message || error.code
        );

        return res.status(500).json({ message: error.message || error.code });
    }
};

// Delete a project
export const deleteProject = async (req: Request, res: Response) => {
    try {
        const userId = req.userId;
        if (!userId) {
            return res.status(401).json({ message: "Unauthorized" });
        }

        const { projectId } = req.params;
        if (!projectId) {
            return res.status(400).json({ message: "Missing project ID" });
        }

        const project = await prisma.websiteProject.findUnique({
            where: {
                id: projectId,
                userId,
            },
        });

        if (!project) {
            return res.status(404).json({ message: "Project not found" });
        }

        await prisma.websiteProject.delete({
            where: {
                id: projectId,
                userId,
            },
        });

        res.json({ message: "Project deleted successfully" });
    } catch (error: any) {
        console.error(
            "Error in deleteProject controller",
            error.message || error.code
        );

        return res.status(500).json({ message: error.message || error.code });
    }
};

// Rename a project
export const renameProject = async (req: Request, res: Response) => {
    try {
        const userId = req.userId;
        if (!userId) {
            return res.status(401).json({ message: "Unauthorized" });
        }

        const { projectId } = req.params;
        if (!projectId) {
            return res.status(400).json({ message: "Missing project ID" });
        }

        const { name } = req.body;
        if (typeof name !== "string" || !name.trim()) {
            return res.status(400).json({ message: "Project name is required" });
        }

        const project = await prisma.websiteProject.findUnique({
            where: {
                id: projectId,
                userId,
            },
        });

        if (!project) {
            return res.status(404).json({ message: "Project not found" });
        }

        const updatedProject = await prisma.websiteProject.update({
            where: {
                id: projectId,
                userId,
            },
            data: {
                name: name.trim(),
            },
        });

        return res.json({
            message: "Project renamed successfully",
            name: updatedProject.name,
        });
    } catch (error: any) {
        console.error(
            "Error in renameProject controller",
            error.message || error.code
        );

        return res.status(500).json({ message: error.message || error.code });
    }
};

// Getting project code for preview
export const getProjectPreview = async (req: Request, res: Response) => {
    try {
        const userId = req.userId;
        if (!userId) {
            return res.status(401).json({ message: "Unauthorized" });
        }

        const { projectId } = req.params;
        if (!projectId) {
            return res.status(400).json({ message: "Missing project ID" });
        }

        const project = await prisma.websiteProject.findFirst({
            where: {
                id: projectId,
                userId,
            },
            include: {
                versions: true,
            },
        });

        if (!project) {
            return res.status(404).json({ message: "Project not found" });
        }

        res.json({ project });
    } catch (error: any) {
        console.error(
            "Error in getProjectPreview controller",
            error.message || error.code
        );

        return res.status(500).json({ message: error.message || error.code });
    }
};

// Get published projects
export const getPublishedProjects = async (req: Request, res: Response) => {
    try {
        const page = Number(req.query.page ?? 1);
        if (!Number.isSafeInteger(page) || page < 1) {
            return res.status(400).json({ message: "Invalid page number" });
        }

        const pageSize = 5;
        const skip = (page - 1) * pageSize;
        if (!Number.isSafeInteger(skip)) {
            return res.status(400).json({ message: "Invalid page number" });
        }

        const projects = await prisma.websiteProject.findMany({
            where: {
                isPublished: true,
            },
            include: {
                user: true,
            },
            orderBy: [{ createdAt: "desc" }, { id: "desc" }],
            skip,
            take: pageSize + 1,
        });
        const hasMore = projects.length > pageSize;

        res.set(
            "Cache-Control",
            "public, max-age=60, stale-while-revalidate=300"
        );
        res.json({ projects: projects.slice(0, pageSize), hasMore });
    } catch (error: any) {
        console.error(
            "Error in getPublishedProjects controller",
            error.message || error.code
        );

        return res.status(500).json({ message: error.message || error.code });
    }
};

// Get a single project by id
export const getProjectById = async (req: Request, res: Response) => {
    try {
        const { projectId } = req.params;
        if (!projectId) {
            return res.status(400).json({ message: "Missing project ID" });
        }

        const project = await prisma.websiteProject.findFirst({
            where: {
                id: projectId,
            },
        });

        if (
            !project ||
            project.isPublished === false ||
            !project?.current_code
        ) {
            return res.status(404).json({ message: "Project not found" });
        }

        res.json({ code: project.current_code });
    } catch (error: any) {
        console.error(
            "Error in getProjectById controller",
            error.message || error.code
        );

        return res.status(500).json({ message: error.message || error.code });
    }
};

// Save project code
export const saveProjectCode = async (req: Request, res: Response) => {
    try {
        const userId = req.userId;
        if (!userId) {
            return res.status(401).json({ message: "Unauthorized" });
        }

        const { projectId } = req.params;
        if (!projectId) {
            return res.status(400).json({ message: "Missing project ID" });
        }

        const { code } = req.body;
        if (typeof code !== "string") {
            return res.status(400).json({ message: "Code must be a string" });
        }
        if (!code) {
            return res.status(400).json({ message: "Missing code" });
        }

        const htmlCode = extractHtmlDocument(code);
        if (!htmlCode) {
            return res
                .status(400)
                .json({ message: "Code must contain a complete HTML document" });
        }

        const project = await prisma.websiteProject.findUnique({
            where: {
                id: projectId,
                userId,
            },
        });

        if (!project) {
            return res.status(404).json({ message: "Project not found" });
        }

        await prisma.websiteProject.update({
            where: {
                id: projectId,
            },
            data: {
                current_code: htmlCode,
                current_version_index: "",
            },
        });

        res.json({ message: "Code saved successfully" });
    } catch (error: any) {
        console.error(
            "Error in saveProjectCode controller",
            error.message || error.code
        );

        return res.status(500).json({ message: error.message || error.code });
    }
};
