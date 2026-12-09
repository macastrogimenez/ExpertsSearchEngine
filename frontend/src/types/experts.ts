export interface Expert {
    first_name: string,
    last_name: string,
    email: string,
    job_title: string,
    uuid:string
}

export interface Course {
    title: string,
    semester: string,
    language: string,
    abstract: string,
    description: string,
    programme: string,
    id: string

}

export interface Project {
    title: string,
    period_start_date: string,
    period_end_date: string,
    description: string,
    uuid: string
}

export interface Paper {
    title: string,
    subtitle: string,
    year: string,
    abstract: string,
    file_url: string,
    uuid: string
}

export interface ExpertData {
    expert: Expert | null,
    courses: Course[],
    projects: Project[],
    papers: Paper[]
}

export type Response<T extends object> = { person_uuid: string } & T

export interface Doc {
    document_id: string ,
    type: string,
    title: string,
    snippet: string
}

export interface SemanticExpert {
    expert_id: string,
    name: string,
    rank: number,
    aggregate_score: number, 
    evidence: Doc[]
}

export interface SSResponse {
    query: string,
    experts: SemanticExpert[]
}


