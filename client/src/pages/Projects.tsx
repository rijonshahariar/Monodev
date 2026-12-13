import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
    ArrowBigDownDashIcon,
    CopyIcon,
    EyeIcon,
    EyeOffIcon,
    FullscreenIcon,
    LaptopIcon,
    Loader2Icon,
    MessageSquareIcon,
    SaveIcon,
    SmartphoneIcon,
    TabletIcon,
    XIcon,
} from "lucide-react";
import { toast } from "sonner";
import type { Project } from "../types";
import Sidebar from "../components/Sidebar";
import ProjectPreview, {
    type ProjectPreviewRef,
} from "../components/ProjectPreview";
import api from "@/config/axios";
import { authClient } from "@/lib/auth-client";
import { invalidateCachedData } from "@/lib/data-cache";

const Projects = () => {
    const { projectId } = useParams();
    const { data: session, isPending } = authClient.useSession();
    const navigate = useNavigate();

    const [project, setProject] = useState<Project | null>(null);
    const [loading, setLoading] = useState(true);
    const [isGenerating, setIsGenerating] = useState(true);
    const [device, setDevice] = useState<"phone" | "tablet" | "desktop">
        ("desktop");
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const previewRef = useRef<ProjectPreviewRef>(null);

    const fetchRequestRef = useRef<Promise<void> | null>(null);

    const fetchProject = useCallback(async () => {
        if (fetchRequestRef.current) return fetchRequestRef.current;

        try {
            const request = api.get(`/api/user/project/${projectId}`);
            const promise = request
                .then(({ data }) => {
                    setProject(data.project);
                    setLoading(false);
                    if (!data.project.current_code) {
                        setIsGenerating(true);
                    } else {
                        setIsGenerating(false);
                    }
                })
                .catch((error: any) => {
                    toast.error(
                        error?.response?.data?.message ||
                        error.message ||
                        "Something went wrong"
                    );
                    console.error(error);
                })
                .finally(() => {
                    fetchRequestRef.current = null;
                });

            fetchRequestRef.current = promise;
            await promise;
        } catch (error: any) {
            // Handled by the promise request above.
        }
    }, [projectId]);

    const saveProject = async () => {
        if (!previewRef.current) return;

        const code = previewRef.current.getCode();
        if (!code) return;

        setIsSaving(true);
        try {
            const { data } = await api.put(`/api/project/save/${projectId}`, {
                code,
            });
            toast.success(data.message);
            invalidateCachedData("my-projects:");
        } catch (error: any) {
            toast.error(
                error?.response?.data?.message ||
                error.message ||
                "Something went wrong"
            );
            console.error(error);
        } finally {
            setIsSaving(false);
        }
    };
    const downloadCode = () => {
        const code = previewRef.current?.getCode() || project?.current_code;
        if (!code) {
            if (isGenerating) {
                return;
            }

            return;
        }

        const element = document.createElement("a");
        const file = new Blob([code], { type: "text/html" });
        element.href = URL.createObjectURL(file);
        element.download = `index.html`;
        document.body.appendChild(element);
        element.click();
    };

    const togglePublish = async () => {
        try {
            const { data } = await api.get(
                `/api/user/publish-toggle/${projectId}`
            );
            toast.success(data.message);
            invalidateCachedData("community:");
            invalidateCachedData("my-projects:");
            setProject((prev) =>
                prev ? { ...prev, isPublished: !prev.isPublished } : null
            );
        } catch (error: any) {
            toast.error(
                error?.response?.data?.message ||
                    error.message ||
                    "Something went wrong"
            );
            console.error(error);
        }
    };

    const copyLiveLink = async (id: string) => {
        const liveLink = `${window.location.origin}/view/${id}`;
        try {
            await navigator.clipboard.writeText(liveLink);
            toast.success("Live link copied");
        } catch (error: any) {
            toast.error(error.message || "Unable to copy live link");
            console.error(error);
        }
    };

    useEffect(() => {
        if (session?.user) {
            fetchProject();
        } else if (!isPending && !session?.user) {
            navigate("/");
            toast.error("Please login to view your project.");
        }
    }, [session?.user, isPending, navigate, fetchProject]);

    useEffect(() => {
        if (!project || project.current_code || document.hidden) return;

        let timeoutId: number | undefined;
        let cancelled = false;

        const pollProject = async () => {
            timeoutId = undefined;
            if (cancelled || document.hidden) return;
            await fetchProject();
            if (!cancelled) {
                timeoutId = window.setTimeout(pollProject, 10000);
            }
        };

        const handleVisibilityChange = () => {
            if (document.hidden) {
                if (timeoutId !== undefined) {
                    window.clearTimeout(timeoutId);
                    timeoutId = undefined;
                }
            } else if (timeoutId === undefined) {
                void pollProject();
            }
        };

        timeoutId = window.setTimeout(pollProject, 10000);
        document.addEventListener("visibilitychange", handleVisibilityChange);

        return () => {
            cancelled = true;
            if (timeoutId !== undefined) {
                window.clearTimeout(timeoutId);
            }
            document.removeEventListener("visibilitychange", handleVisibilityChange);
        };
    }, [project?.id, project?.current_code, fetchProject]);

    if (loading) {
        return (
            <div className="flex items-center justify-center h-screen">
                <Loader2Icon className="size-15 animate-spin text-emerald-700" />
            </div>
        );
    }

    if (!project) {
        return (
            <div className="flex flex-col items-center justify-center h-screen text-white">
                <h1 className="text-2xl font-semibold">Project not found</h1>
                <button
                    onClick={() => navigate("/projects")}
                    className="mt-4 px-4 py-2 rounded-md bg-emerald-600 hover:bg-emerald-500 transition-colors"
                >
                    Back to My Projects
                </button>
            </div>
        );
    }

    return project ? (
        <div className="flex flex-col h-screen w-full bg-gray-900 text-white">
            <div className="flex max-sm:flex-col sm:items-center gap-4 px-4 py-2 no-scrollbar">
                <div className="flex items-center gap-2 sm:min-w-90 text-nowrap">
                    <img
                        src="/favicon.svg"
                        alt="Logo"
                        className="h-6 cursor-pointer"
                        onClick={() => navigate("/")}
                    />
                    <div className="max-w-64 sm:max-w-xs">
                        <p className="text-sm text-medium capitalize truncate">
                            {project.name}
                        </p>
                        <p className="text-xs text-gray-400 -mt-0.5">
                            Previewing latest saved version
                        </p>
                    </div>
                    <div className="sm:hidden flex flex-1 justify-end">
                        {isMenuOpen ? (
                            <MessageSquareIcon
                                className="size-6 cursor-pointer"
                                onClick={() => setIsMenuOpen(false)}
                            />
                        ) : (
                            <XIcon
                                className="size-6 cursor-pointer"
                                onClick={() => setIsMenuOpen(true)}
                            />
                        )}
                    </div>
                </div>

                <div className="hidden sm:flex gap-2 bg-gray-950 p-1.5 rounded-md">
                    <SmartphoneIcon
                        onClick={() => setDevice("phone")}
                        className={`size-6 p-1 rounded cursor-pointer ${device === "phone" ? "bg-gray-700" : ""
                            }`}
                    />
                    <TabletIcon
                        onClick={() => setDevice("tablet")}
                        className={`size-6 p-1 rounded cursor-pointer ${device === "tablet" ? "bg-gray-700" : ""
                            }`}
                    />
                    <LaptopIcon
                        onClick={() => setDevice("desktop")}
                        className={`size-6 p-1 rounded cursor-pointer ${device === "desktop" ? "bg-gray-700" : ""
                            }`}
                    />
                </div>

                <div className="flex items-center justify-end flex-1 gap-3 text-xs sm:text-sm">
                     <button
                        onClick={saveProject}
                        disabled={isSaving}
                        className="max-sm:hidden bg-gray-800 hover:bg-gray-700 text-white px-3.5 py-1 flex items-center gap-2 rounded sm:rounded-sm transition-colors border border-gray-700"
                    >
                        {isSaving ? (
                            <Loader2Icon className="animate-spin" size={16} />
                        ) : (
                            <SaveIcon size={16} />
                        )}
                        Save
                    </button>
                    <Link
                        to={`/preview/${projectId}`}
                        target="_blank"
                        className="flex items-center gap-2 px-4 py-1 rounded sm:rounded-sm border border-gray-700 hover:bg-gray-500 transition-colors"
                    >
                        <FullscreenIcon size={16} /> Preview
                    </Link>
                    <button
                        onClick={downloadCode}
                        className="bg-linear-to-br from-emerald-900 to-emerald-600 hover:from-emerald-600 hover:to-emerald-500 text-white px-3.5 py-1 flex items-center gap-2 rounded sm:rounded-sm transition-colors"
                    >
                        <ArrowBigDownDashIcon size={16} /> Download
                    </button>
                    <button
                        onClick={togglePublish}
                        className="bg-linear-to-br from-emerald-900 to-emerald-600 hover:from-emerald-600 hover:to-emerald-500 text-white px-3.5 py-1 flex items-center gap-2 rounded sm:rounded-sm transition-colors"
                    >
                        {project.isPublished ? (
                            <EyeOffIcon size={16} />
                        ) : (
                            <EyeIcon size={16} />
                        )}
                        {project.isPublished ? "Unpublish" : "Publish"}
                    </button>
                    {project.isPublished && (
                            <button
                                onClick={() => void copyLiveLink(project.id)}
                                className="bg-linear-to-br from-emerald-900 to-emerald-600 hover:from-emerald-600 hover:to-emerald-500 text-white px-3.5 py-1 flex items-center gap-2 rounded sm:rounded-sm transition-colors"
                            >
                                <CopyIcon size={16} />
                                Copy
                            </button>
                    )}
                </div>
            </div>

            <div className="flex flex-1 overflow-auto">
                <Sidebar
                    isMenuOpen={isMenuOpen}
                    isGenerating={isGenerating}
                    setIsGenerating={setIsGenerating}
                    project={project}
                    setProject={(p) => setProject(p)}
                />
                <div className="flex-1 p-2 pl-0">
                    <ProjectPreview
                        ref={previewRef}
                        project={project}
                        isGenerating={isGenerating}
                        device={device}
                    />
                </div>
            </div>
        </div>
    ) : (
         <div className="flex items-center justify-center h-screen">
            <p className="text-2xl font-medium text-gray-200">
                Unable to load project!
            </p>
        </div>
    );
};

export default Projects;
