import File from "../../models/File.model.js";
import fsExtra from 'fs-extra';
const { remove } = fsExtra
export const getAllFiles = async(req,res)=>{
	const {page = 1,limit = 10,keyWord,sortBy = "new"} = req.query
	const pageInt = parseInt(page);
	const limitInt = parseInt(limit);
	const filter = {}
	const sort = {}
	if(sortBy){
		switch(sortBy){
			case "new":
				sort.createdAt = -1
				break;
			case "old":
				sort.createdAt = 1
				break;
			case "a-z":
				sort.filename = 1
				break;
			case "z-a":
				sort.filename = -1
				break;
			default:
				sort.createdAt = -1
		}
	}
	if (keyWord?.trim()) {
		const keyword = keyWord.trim();

		filter.$or = [
			{ filename: { $regex: keyword, $options: 'i' } },
			{ 'userId.email': { $regex: keyword, $options: 'i' } },
			{
				$expr: {
					$regexMatch: {
						input: { $toString: "$size" },
						regex: keyword,
						options: "i"
					}
				}
			}
		];
	}


	const skip = (pageInt - 1) * limitInt;

	const [files,total] = await Promise.all([
		File.find(filter).sort(sort).skip(skip).limit(limitInt).populate('userId'),
	  	File.countDocuments(filter)
	])


	res.status(200).json({
		files,
		pagination: {
			total,
			page:pageInt,
			limit:limitInt,
			totalPages: Math.ceil(total / limitInt),
		},
	});
}

export const removeFileById = async(req,res)=>{
	const fileId = req.params.id;
	console.log(fileId);
	if(!fileId) return res.status(400).json({ message: 'File not found' });
	const file = await File.findByIdAndDelete(fileId);
	if(!file) return res.status(404).json({ message: 'File not found' });
	await remove(file.filePath);
	res.status(200).json({ message: 'File deleted successfully' });
}