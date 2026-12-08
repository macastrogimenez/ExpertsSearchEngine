export interface Expert {
    first_name: string,
    last_name: string,
    email: string,
    job_title: string
}

export interface Course {
    title: string,
    semester: string,
    language: string,
    abstract: string,
    description: string,
    programme: string
}

export interface Project {
    title: string,
    period_start_date: string,
    period_end_date: string,
    description: string
}

export interface Paper {
    title: string,
    subtitle: string,
    year: string,
    abstract: string,
    file_url: string
}

export interface ExpertData {
    expert: Expert,
    courses: Course[],
    projects: Project[],
    papers: Paper[]
}

export interface Response<T> {
    person_uuid: string,
    data: T
}
