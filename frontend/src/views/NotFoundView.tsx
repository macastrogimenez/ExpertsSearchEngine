import { useNavigate } from "react-router";

function NotFoundView (){

    const navigate = useNavigate();
    
    
    return(
        <>
            <h1>404 - Not found</h1>
            <span>This page does not exist</span>
            <button className="btn btn-outline btn-primary" onSubmit={()=> navigate('/')}> Go back to home page </button>``
        </>
    )
}

export default NotFoundView;