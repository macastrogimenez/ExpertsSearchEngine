import type { Expert, Course, Project, Paper, ExpertData, Response } from "../types/experts";

async function fetchData<T> (url: string, signal: AbortSignal): Promise<T> {
    const resp = await fetch(url,{
            method: "GET", 
            headers: {
                "Content-Type": "application/json"
            }, 
            signal: signal
        }
    );
    if (!resp.ok){
        throw new Error (`request failed: ${resp.status}`)
    }
    return resp.json();
}

export async function getExpertData( uuid: string, signal: AbortSignal): Promise<ExpertData>{
    const params = new URLSearchParams();
    params.append("person_uuid",uuid);

    const urlExpert = `/api/person?${(params)}`;
    const urlCourses = `/api/coursesByPerson?${params}`;
    const urlPapers = `/api/papersByPerson?${params}`;
    const urlProjects = `/api/projectsByPerson?${params}`;

    const [{ data: people }, { courses }, { projects }, { papers }] = await Promise.all([
        fetchData<Response<{ data: Expert[] }>>(urlExpert, signal),
        fetchData<Response<{ courses: Course[] }>>(urlCourses, signal),
        fetchData<Response<{ projects: Project[] }>>(urlProjects, signal),
        fetchData<Response<{ papers: Paper[] }>>(urlPapers, signal)
    ])

    return { expert: people[0] ?? null, courses, projects, papers };
}
