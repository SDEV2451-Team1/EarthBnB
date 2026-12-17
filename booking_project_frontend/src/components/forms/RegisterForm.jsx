import { useState } from 'react'

function RegisterForm({ onSubmit, isLoading = false }) {
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState('guest')

  function handleSubmit(e) {
    e.preventDefault()
    if (isLoading) return

    onSubmit({ username, email, password, role })
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="form-control">
        <label className="label" htmlFor="username">
          <span className="label-text">Username</span>
        </label>
        <input
          id="username"
          type="text"
          placeholder="Enter your username"
          className="input input-bordered w-full"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          required
        />
      </div>
      <div className="form-control">
        <label className="label" htmlFor="email">
          <span className="label-text">Email</span>
        </label>
        <input
          id="email"
          type="email"
          placeholder="Enter your email"
          className="input input-bordered w-full"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
      </div>
      <div className="form-control">
        <label className="label" htmlFor="password">
          <span className="label-text">Password</span>
        </label>
        <input
          id="password"
          type="password"
          placeholder="Enter your password"
          className="input input-bordered w-full"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
      </div>
      <div className="form-control">
        <label className="label" htmlFor="role">
          <span className="label-text">Role</span>
        </label>
        <select
          id="role"
          className="select select-bordered w-full"
          value={role}
          onChange={(e) => setRole(e.target.value)}
          required
        >
          <option value="guest">Guest</option>
          <option value="host">Host</option>
        </select>
      </div>
      <button type="submit" className="btn bg-success w-full mt-2 text-white" disabled={isLoading}>
        {isLoading ? <span className="loading loading-spinner loading-sm" /> : 'Register'}
      </button>
    </form>
  )
}

export default RegisterForm
