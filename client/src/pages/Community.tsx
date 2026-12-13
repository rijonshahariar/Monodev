import { useCallback, useEffect, useState } from "react";
import { ChevronsDown } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";

import type { Project } from "../types";
import api from "@/config/axios";
import {
    fetchCachedData,
    getCachedData,
} from "@/lib/data-cache";

const COMMUNITY_CACHE_KEY = "community:projects";
const COMMUNITY_CACHE_TTL_MS = 60 * 1000;

type PublishedProjectsPage = {
    projects: Project[];
    hasMore: boolean;
};

const getErrorMessage = (error: unknown) => {
    if (typeof error === "object" && error !== null && "response" in error) {
        const response = error.response;
        if (
            typeof response === "object" &&
            response !== null &&
            "data" in response
        ) {
            const data = response.data;
            if (
                typeof data === "object" &&
                data !== null &&
                "message" in data &&
                typeof data.message === "string"
            ) {
                return data.message;
            }
        }
    }

    return error instanceof Error ? error.message : "Something went wrong";
};

const Community = () => {
    const firstPageCacheKey = `${COMMUNITY_CACHE_KEY}:page:1`;
    const cachedFirstPage =
        getCachedData<PublishedProjectsPage>(firstPageCacheKey);
    const [loading, setLoading] = useState(!cachedFirstPage);
    const [loadingMore, setLoadingMore] = useState(false);
    const [projects, setProjects] = useState<Project[]>(
        cachedFirstPage?.projects ?? []
    );
    const [hasMore, setHasMore] = useState(cachedFirstPage?.hasMore ?? true);
    const [nextPage, setNextPage] = useState(2);
    const navigate = useNavigate();

    const fetchProjects = useCallback(async () => {
        try {
            const data = await fetchCachedData(
                firstPageCacheKey,
                async () => {
                    const response = await api.get(
                        `/api/project/published?page=1`
                    );
                    return response.data as PublishedProjectsPage;
                },
                COMMUNITY_CACHE_TTL_MS
            );
            setProjects(data.projects);
            setHasMore(data.hasMore);
            setLoading(false);
        } catch (error: unknown) {
            toast.error(getErrorMessage(error));
            console.error(error);
            setLoading(false);
        }
    }, [firstPageCacheKey]);
    useEffect(() => {
        fetchProjects();
    }, [fetchProjects]);

    const loadMoreProjects = async () => {
        if (loadingMore || !hasMore) return;

        setLoadingMore(true);
        try {
            const page = nextPage;
            const data = await fetchCachedData(
                `${COMMUNITY_CACHE_KEY}:page:${page}`,
                async () => {
                    const response = await api.get(
                        `/api/project/published?page=${page}`
                    );
                    return response.data as PublishedProjectsPage;
                },
                COMMUNITY_CACHE_TTL_MS
            );
            setProjects((currentProjects) => [
                ...currentProjects,
                ...data.projects,
            ]);
            setHasMore(data.hasMore);
            setNextPage(page + 1);
        } catch (error: unknown) {
            toast.error(getErrorMessage(error));
            console.error(error);
        } finally {
            setLoadingMore(false);
        }
    };

    const formatDaysAgo = (dateString: string) => {
        const created = new Date(dateString).getTime();
        const diffInDays = Math.max(
            1,
            Math.floor((Date.now() - created) / (1000 * 60 * 60 * 24))
        );
        return `${diffInDays} days ago`;
    };

    return (
        <>
            <div className="px-4 md:px-16 lg:px-24 xl:px-32">
                <div className="flex items-center justify-between pt-10 mb-6">
                            <h1 className="text-[40px] leading-[48px] md:text-6xl md:leading-[70px] mt-4 font-semibold max-w-3xl">
                                Published Projects from the <span className="text-emerald-500">Community</span>
                            </h1>

                        </div>
                {loading ? (
                    <div className="py-10 min-h-[80vh]" aria-label="Loading published projects" aria-busy="true">

                        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
                            {Array.from({ length: 5 }).map((_, index) => (
                                <div
                                    key={index}
                                    className="mx-auto w-full overflow-hidden rounded-2xl border border-gray-700/80 bg-gray-900/70 shadow-[0_10px_30px_rgba(0,0,0,0.2)]"
                                >
                                    <div className="relative h-[310px] w-full animate-pulse bg-gradient-to-br from-gray-900 via-gray-800 to-gray-950">
                                        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent" />

                                        <div className="absolute inset-x-0 bottom-0 p-3">
                                            <div className="mb-3 h-4 w-3/4 rounded bg-gray-500/50" />
                                            <div className="flex items-center justify-between gap-2">
                                                <div className="h-7 w-7 rounded-full bg-gray-500/50" />
                                                <div className="h-3 w-20 rounded bg-gray-500/50" />
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                ) : projects.length > 0 ? (
                    <div className="py-10 min-h-[80vh]">

                        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
                            {projects.map((project: Project) => (
                                <Link
                                    to={`/view/${project.id}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    key={project.id}
                                    className="group relative mx-auto block w-full  overflow-hidden rounded-2xl border border-gray-700/80 bg-gray-900/70 shadow-[0_10px_30px_rgba(0,0,0,0.2)] transition-all duration-300 hover:-translate-y-1 hover:border-emerald-500 hover:shadow-[0_20px_40px_rgba(99,102,241,0.18)]"
                                >
                                    <div className="relative h-[310px] w-full overflow-hidden bg-gradient-to-br from-gray-900 via-gray-800 to-gray-950">
                                        {project.current_code ? (
                                            <iframe
                                                srcDoc={project.current_code}
                                                className="absolute inset-0 h-[800px] w-[1200px] origin-top-left scale[0.5] md:scale-[0.25] cursor-pointer select-none pointer-events-none"
                                                sandbox="allow-scripts allow-same-origin"
                                                title={project.name}
                                            />
                                        ) : (
                                            <div className="flex h-full items-center justify-center text-sm text-gray-400">
                                                No Preview Available
                                            </div>
                                        )}

                                        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent" />

                                        <div className="absolute inset-x-0 bottom-0 p-3">
                                            <h2 className="mb-3 line-clamp-2 text-base font-semibold text-white">
                                                {project.name}
                                            </h2>

                                            <div className="flex items-center justify-between gap-2">
                                                <div className="flex items-center gap-2">
                                                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-[11px] font-bold text-black shadow-md">
                                                        {project?.user?.name?.slice(0, 1) || "U"}
                                                    </span>
                                                </div>

                                                <span className="text-xs font-medium text-gray-300">
                                                    {formatDaysAgo(project.createdAt)}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                </Link>
                            ))}
                        </div>
                        {hasMore && (
                            <div className="mt-8 flex justify-center">
                                <button
                                    type="button"
                                    onClick={loadMoreProjects}
                                    disabled={loadingMore}
                                    className="rounded-md bg-emerald-500 px-6 py-2.5 font-medium text-white transition-all hover:bg-emerald-600 active:scale-95 disabled:cursor-wait disabled:opacity-70"
                                >
                                    {loadingMore ? "Loading..." : "Load More"}{" "}
                                    <ChevronsDown className="ml-2 inline-block h-4 w-4" />
                                </button>
                            </div>
                        )}
                    </div>
                ) : (
                    <div className="flex flex-col items-center justify-center h-[80vh]">
                        <h1 className="text-3xl font-semibold text-gray-300">
                            No projects published yet!
                        </h1>
                        <button
                            onClick={() => navigate("/")}
                            className="text-white px-5 py-2 mt-5 rounded-md bg-emerald-500 hover:bg-emerald-600 active:scale-95 transition-all"
                        >
                            Create New Project
                        </button>
                    </div>
                )}
            </div>
        </>
    );
};

export default Community;
