import type { Expert, Course, Project, Paper, ExpertData, Response } from "../types/experts";

async function fetchData<T> (url: string, signal: AbortSignal): Promise<T> {
    const resp = await fetch(url,{signal});
    if (!resp.ok){
        throw new Error (`request failed: ${resp.status}`)
    }

    return resp.json();
}

export async function getExpertData( uuid: string, signal: AbortSignal): Promise<ExpertData>{
    const urlExpert = `/api/person?person_uuid=${encodeURIComponent(uuid)}`;
    const urlCourses = `/api/coursesByPerson?person_uuid=${encodeURIComponent(uuid)}`;
    const urlPapers = `/api/papersByPerson?person_uuid=${encodeURIComponent(uuid)}`;
    const urlProjects = `/api/projectsByPerson?person_uuid=${encodeURIComponent(uuid)}`;

    
    const expert = (await fetchData<Response<Expert>>(urlExpert, signal))?.data;
    const courses = (await fetchData<Response<Course[]>>(urlCourses, signal))?.data;
    const projects = (await fetchData<Response<Project[]>>(urlProjects, signal))?.data;
    const papers = (await fetchData<Response<Paper[]>>(urlPapers, signal))?.data;

    return {expert,courses,projects,papers};
    
}
