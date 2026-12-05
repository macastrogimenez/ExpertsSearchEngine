//import { useParams} from "react-router-dom"
//import { useState, useEffect } from "react";




function ExpertDetailView (){
    // const {id} = useParams();
    // const {data,setData} = useState(null);
    // const {loading,setLoading} = useState(true);
    // const {error,setError} = useState (null);


    // useEffect(
    //     () => {
    //         if(!id) return;
    //         setLoading(true);

    //     }
    //     ,[id])

    //function fetchUserDetails


    return(
        <>
            <h1>{}</h1>
            {/* profile image */}
            <div className="avatar">
                <div className="w-24 rounded">
                    <img alt="Tailwind-CSS-Avatar-component" src="https://img.daisyui.com/images/profile/demo/batperson@192.webp" />
                </div>
            </div>

            {/* profile image */}

        </>
    )
}

export default ExpertDetailView