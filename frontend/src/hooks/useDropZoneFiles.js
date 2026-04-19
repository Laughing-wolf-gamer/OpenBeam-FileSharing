import { useCallback, useMemo, useState } from "react"

export const useDropZoneFiles = () => {
	const [files, setFiles] = useState([])

	const totalBytes = useMemo(
		() => files.reduce((sum, f) => sum + (f.size || 0), 0),
		[files]
	)

	const addFiles = useCallback((acceptedFiles) => {
		const newFiles = acceptedFiles.map(f => ({
		...f,
		id: generateId(),
		}))

		setFiles(prev => [...prev, ...newFiles])
	}, [])

	const removeFile = useCallback((id) => {
		setFiles(prev => prev.filter(f => f.id !== id))
	}, [])

	const clearFiles = useCallback(() => {
		setFiles([])
	}, [])

	return {
		files,
		totalBytes,
		addFiles,
		removeFile,
		clearFiles,
	}
}