import { Link, useLocation } from "react-router";
import useAuth from "../../hooks/useAuth";

function Navbar() {
  const { user, logout } = useAuth();
  const location = useLocation();

  return (
    <div className="navbar bg-base-100 shadow-sm">
      <div className="flex-1">
        <Link to="/" className="text-xl font-bold text-green-600">
          EarthBnB
        </Link>
      </div>
      <div className="flex-none">
        {/* DaisyUI dropdown */}
        {user ? (
          <div className="dropdown dropdown-end">
            <div
              tabIndex={0}
              role="button"
              className="btn m-1 bg-green-600 text-white text-lg btn-circle"
            >
              {user.username && user.username.charAt(0).toUpperCase()}
            </div>
            <ul
              tabIndex={-1}
              className="dropdown-content menu z-1 w-52 p-2 shadow-sm bg-base-100 rounded-box"
            >
              <li className="menu-title">{user.username}</li>
              {user.role === "host" && (
                <li className="text-green-600">
                  <Link to={`/hosts/${user.id}`}>My Host Profile</Link>
                </li>
              )}
              <li className="text-red-600">
                <button type="button" onClick={() => logout()}>
                  Sign Out
                </button>
              </li>
            </ul>
          </div>
        ) : (
          <div className="flex gap-2">
            <Link
              to="/register"
              className="btn btn-outline btn-success btn-sm"
            >
              Register
            </Link>
            <Link
              to="/login"
              state={{ from: location }}
              className="btn btn-success btn-sm text-white"
            >
              Sign In
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}

export default Navbar;
