import { useParams} from "react-router-dom"
//import { useState, useEffect } from "react";
import photoUrlsByUuid from "../services/photos";
import { getExpertData } from "../services/expertService";
import type { ExpertData } from "../types/experts";
import { useEffect, useState } from "react";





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

    if (loading) return <p>Loading expert ...</p>;
    if (error) return <p>Error: {error} </p>;
    if (!data?.expert) return <p>No data available </p>;

    const { expert, courses, projects, papers } = data;

        return(
        <>
            <section className="">
                {/* profile image */}
                <div className="avatar">
                    <div className="w-24 rounded">
                        <img alt="Tailwind-CSS-Avatar-component" src={photo} />
                    </div>
                </div>
                <h1>{expert.first_name} {expert.last_name}</h1>
                <h2>{expert.job_title}</h2>
                <p>Contact: {expert.email}</p>
            </section>
            <>
            {/*not rendering because: installHook.js:1 Functions are not valid as a React child. This may happen if you return children instead of <children /> from render. Or maybe you meant to call this function rather than return it.
                <Fragment>{children}</Fragment>
                
            In ResultsView the ul of li render because they are natural children of ul
                */}
            {() => {
                    courses.map( (course) => {
                        return (
                            <div className="card bg-base-100 w-96 shadow-sm">
                                <div className="card-body">
                                    <h2 className="card-title">{course.title}</h2>
                                    <h3>{course.semester}</h3>
                                    <p>{course.abstract}</p>
                                    <p></p>
                                    <div className="card-actions justify-end">
                                    </div>
                                </div>
                            </div>
                        )
                    })
                }
            }
            </>
            
            

            
            
            

        </>

    //TODO: Finish the page with the following code - from this conversation https://chatgpt.com/s/t_6b18577831c08191ad2e3455dcb99cf4
//     const { expert, courses, projects, papers } = data;

//   return (
//     <main>
//       <section>
//         <h1>{expert.name}</h1>
//         <p>{expert.email}</p>
//         <p>{expert.biography}</p>
//       </section>

//       <section>
//         <h2>Courses</h2>

//         {courses.map((course) => (
//           <article key={course.id}>
//             <h3>{course.title}</h3>
//             <p>{course.description}</p>
//           </article>
//         ))}
//       </section>

//       <section>
//         <h2>Projects</h2>

//         {projects.map((project) => (
//           <article key={project.id}>
//             <h3>{project.title}</h3>
//             <p>{project.description}</p>
//           </article>
//         ))}
//       </section>

//       <section>
//         <h2>Papers</h2>

//         {papers.map((paper) => (
//           <article key={paper.id}>
//             <h3>{paper.title}</h3>
//             <p>{paper.publicationDate}</p>
//           </article>
//         ))}
//       </section>
//     </main>




    )
}

export default ExpertDetailView
