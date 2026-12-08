import { UNSAFE_createClientRoutesWithHMRRevalidationOptOut, useParams} from "react-router-dom"
//import { useState, useEffect } from "react";
import photoUrlsByUuid from "../services/photos";
import { getExpertData } from "../services/expertService";
import { Expert, ExpertData } from "../types/experts";
import { useEffect, useState } from "react";
import { sign } from "crypto";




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
                    if(signal.aborted){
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
    if (!data) return <p>No data available </p>;

    //TODO: Finish the page with the following code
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



    return(
        <>
            <h1>{}</h1>
            {/* profile image */}
            <div className="avatar">
                <div className="w-24 rounded">
                    <img alt="Tailwind-CSS-Avatar-component" src={photo} />
                </div>
            </div>
            

        </>
    )
}

export default ExpertDetailView