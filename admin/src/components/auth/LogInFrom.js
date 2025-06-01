import React, { useEffect, useState } from 'react'
import { useAuth } from '../../context/AuthContext';
import { FileText } from 'lucide-react';

const LogInFrom = () => {
  const [email, setEmail] = useState('');
	const [password, setPassword] = useState('');
	const [isLoading, setIsLoading] = useState(false);
	
	const { login,error,switchToRegister } = useAuth();

	const handleSubmit = async (e) => {
		e.preventDefault();
		setIsLoading(true);
		// setError('');
		
		try {
			login(email, password);
		} catch (err) {
			// setError('Invalid credentials. Please try again.');
		} finally {
			setIsLoading(false);
		}
	};

	return (
		<div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 px-4 sm:px-6 lg:px-8">
			<div className="max-w-md w-full space-y-8 bg-white p-10 rounded-xl shadow-lg">
				<div className="text-center">
					<div className="mx-auto h-12 w-12 flex items-center justify-center rounded-full bg-indigo-100">
						<FileText className="h-8 w-8 text-indigo-600" />
					</div>
					<h2 className="mt-6 text-3xl font-extrabold text-gray-900">bean share Admin</h2>
					<p className="mt-2 text-sm text-gray-600">
						Sign in to access your admin dashboard
					</p>
				</div>
				
				<form className="mt-8 space-y-6" onSubmit={handleSubmit}>
					{error && (
						<div className="bg-red-50 border-l-4 border-red-500 p-4 mb-4">
							<div className="flex">
								<div className="ml-3">
								<p className="text-sm text-red-700">{error}</p>
								</div>
							</div>
						</div>
					)}
					
					<div className="rounded-md -space-y-px">
						<div className="mb-4">
							<label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">
								Email address
							</label>
							<input
								id="email"
								name="email"
								type="email"
								autoComplete="email"
								required
								value={email}
								onChange={(e) => setEmail(e.target.value)}
								className="appearance-none relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 focus:z-10 sm:text-sm"
								placeholder="admin@example.com"
							/>
						</div>
						
						<div>
							<label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1">
								Password
							</label>
							<input
								id="password"
								name="password"
								type="password"
								autoComplete="current-password"
								required
								value={password}
								onChange={(e) => setPassword(e.target.value)}
								className="appearance-none relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 focus:z-10 sm:text-sm"
								placeholder="••••••••"
							/>
						</div>
					</div>

					<div className="flex items-center justify-between">
						<div className="flex items-center">
							<input
								id="remember-me"
								name="remember-me"
								type="checkbox"
								className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
							/>
							<label htmlFor="remember-me" className="ml-2 block text-sm text-gray-900">
								Remember me
							</label>
						</div>

						<div className="text-sm">
							<a href="#" className="font-medium text-indigo-600 hover:text-indigo-500">
								Forgot your password?
							</a>
						</div>
					</div>

					<div>
						<button
							type="submit"
							disabled={isLoading}
							className="group relative w-full flex justify-center py-2 px-4 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-70"
						>
							{isLoading ? 'Signing in...' : 'Sign in'}
						</button>
					</div>
					<div className="text-center">
						<button
						type="button"
						onClick={switchToRegister}
						className="text-sm text-indigo-600 hover:text-indigo-500"
						>
						Need an account? Register here
						</button>
					</div>
					<div className="text-center text-sm text-gray-600">
						<p>For demo purposes, any email and password will work</p>
					</div>
				</form>
			</div>
		</div>
	);
}

export default LogInFrom

