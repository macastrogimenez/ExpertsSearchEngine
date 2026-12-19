
import { Link, useLocation, useNavigate } from "react-router-dom";

function Navbar (){
    const navigate = useNavigate();
    const { pathname } = useLocation();

    return (
        <>
            <div className="navbar bg-base-100 shadow-sm">
                <div className="navbar-start">
                    <div className="dropdown">
                        <div tabIndex={0} role="button" className="btn btn-ghost lg:hidden">
                            <svg aria-label="Menu" xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"> <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h8m-8 6h16" /> </svg>
                        </div>  
                    </div>
                    <Link to={'/'}>
                    <button className="btn btn-ghost text-xl">ITU - Experts Search Engine</button>
                    </Link>
                </div>
                <div className="navbar-center hidden lg:flex">
                    <ul className="menu menu-horizontal flex flex-nowrap justify-around content-center items-center gap-4 px-1">
                        {pathname !== "/" && (
                            <li><Link to={"/"} className="flex h-12 min-w-40 items-center justify-center whitespace-nowrap px-3 py-0">Search</Link></li>
                        )}
                        {pathname !== "/chat" && (
                            <li>
                                <Link to="/chat" className="flex h-12 min-w-40 items-center justify-center whitespace-nowrap px-3 py-0">
                                    <div className="aura aura-silver">
                                        <div className="card bg-base-100">
                                            <div className="card-body px-3 py-2">
                                                <p className='font-extralight'>AI guidance agent</p>
                                            </div>
                                        </div>
                                    </div>
                                </Link>
                            </li>
                        )}
                        {pathname !== "/about" && (
                            <li><Link to={"/about"} className="flex h-12 min-w-40 items-center justify-center whitespace-nowrap px-3 py-0">About</Link></li>
                        )}
                    </ul>
                </div>
                <div className="navbar-end">
                    <button type="button" className="btn" onClick={() => void navigate(-1)}>
                        Back
                    </button>
                </div>
            </div>
        </>
    )
}

export default Navbar;
