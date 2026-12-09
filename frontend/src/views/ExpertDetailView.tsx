import { useParams, Link} from "react-router-dom"
//import { useState, useEffect } from "react";
import photoUrlsByUuid from "../services/photos";
import { getExpertData } from "../services/expertService";
import type { ExpertData } from "../types/experts";
import { useEffect, useId, useState } from "react";
import ExpertCardSection from "../otherComponents/ExpertCardSection";

const cardsPerPage = 10;
const previewLength = 340;
const cardClassName = "card bg-base-100 min-w-0 flex-[1_1_20rem] shadow-sm";

function CardDescription({ text }: { text: string | null | undefined }) {
    const [expanded, setExpanded] = useState(false);
    const textId = useId();
    const description = (text ?? "").replace(/<\/?[^>]+(>|$)/g, "");
    const characters = Array.from(description);
    const canExpand = characters.length > previewLength;
    const visibleText = canExpand && !expanded
        ? characters.slice(0, previewLength).join("")
        : description;

    return (
        <>
            <p id={textId}>{visibleText}</p>
            {canExpand && (
                <button
                    type="button"
                    className="btn btn-ghost btn-sm order-last self-end"
                    aria-label={expanded ? "Show less" : "Show full description"}
                    aria-expanded={expanded}
                    aria-controls={textId}
                    onClick={() => setExpanded(!expanded)}
                >
                    {expanded ? "Show less" : "…"}
                </button>
            )}
        </>
    );
}




function ExpertDetailView (){
    const {id} = useParams<{id: string}>();
    
    if(!id) return <p>Missing expert UUID</p>;



    return <ExpertProfile key={id} uuid={id}></ExpertProfile>
}

function ExpertProfile({uuid}:{uuid: string}){
    const [data,setData] = useState<ExpertData | null>(null);
    const [loading,setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const photo = photoUrlsByUuid().get(uuid.toLowerCase());

    useEffect(() => {
            const controller = new AbortController();
            const signal = controller.signal;

            async function loadExpert(){
                try {
                    const result = await getExpertData(uuid, signal);
                    if(!signal.aborted){
                        setData(result);
                    }
                } catch (error) {
                    if(!signal.aborted){
                        setError (error instanceof Error ? error.message : "Failed to load expert info")
                    }
                } finally {
                    if (!signal.aborted){
                        setLoading(false);
                    }
                }
            }
            
            loadExpert();

            return () => controller.abort();
        }, [uuid]
    )

    if (loading) {
        return (
            <div className="grid flex-1 place-items-center" role="status">
                <span className="loading loading-spinner loading-xl" aria-hidden="true" />
                <span className="sr-only">Loading expert…</span>
            </div>
        );
    }
    if (error) return <p>Error: {error} </p>;
    if (!data?.expert) return <p>No data available </p>;

    const { expert, courses, projects, papers } = data;

        return(
        <>
            <header className="mx-auto flex w-full max-w-7xl flex-col items-start gap-5 px-4 py-6 sm:flex-row sm:gap-8 lg:py-8">
                {photo && (
                    <div className="avatar shrink-0">
                        <div className="w-40 rounded sm:w-48">
                            <img alt={`${expert.first_name} ${expert.last_name}`} src={photo} />
                        </div>
                    </div>
                )}
                <div className="min-w-0 space-y-3 text-left">
                    <h1 className="text-4xl font-bold sm:text-5xl">{expert.first_name} {expert.last_name}</h1>
                    <p className="text-xl font-medium sm:text-2xl">{expert.job_title}</p>
                    <p className="wrap-anywhere">Contact: {expert.email}</p>
                </div>
            </header>
            {courses.length == 0 ? <></> : (<ExpertCardSection
                cardsPerPage={cardsPerPage}
                title="Courses"
                items={[...courses].sort((a, b) => parseInt(b.semester.slice(-4)) - parseInt(a.semester.slice(-4)))}
                renderCard={(course) => (
                    <div className={cardClassName} key={`course${course.id}`}>
                        <div className="card-body">
                            <h2 className="card-title">{course.title}</h2>
                            <h3>{course.semester}</h3>
                            <CardDescription text={course.abstract} />
                        </div>
                    </div>
                )}
            />)}
            {projects.length == 0 ? <></> : (<ExpertCardSection
                cardsPerPage={cardsPerPage}
                title="Projects"
                items={[...projects].sort((a, b) => parseInt(b.period_start_date.slice(0,4)) - parseInt(a.period_start_date.slice(0,4)))}
                renderCard={(project) => (
                    <div className={cardClassName} key={`project${project.uuid}`}>
                        <div className="card-body">
                            <h2 className="card-title">{project.title}</h2>
                            <h3>{`Period: ${project.period_start_date} - ${project.period_end_date}`}</h3>
                            <CardDescription text={project.description} />
                        </div>
                    </div>
                )}
            />)}
            {papers.length == 0 ? <></> : (<ExpertCardSection
                cardsPerPage={cardsPerPage}
                title="Papers"
                items={[...papers].sort((a, b) => parseInt(b.year) - parseInt(a.year))}
                renderCard={(paper) => (
                    <div className={cardClassName} key={`paper${paper.uuid}`}>
                        <div className="card-body">
                            <h2 className="card-title">{paper.title}</h2>
                            <h3>{`${paper.subtitle}`}</h3>
                            <h4>{`Year: ${paper.year}`}</h4>
                            <CardDescription text={paper.abstract} />
                            <Link to={paper.file_url} target="_blank">
                                <button className="btn btn-outline btn-primary sm:shrink-0" type="submit">see paper</button>
                            </Link>
                        </div>
                    </div>
                )}
            />)}

        </>


    )
}

export default ExpertDetailView
