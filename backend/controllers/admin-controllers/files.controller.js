import File from "../../models/File.model.js";

export const getAllFiles = async(req,res)=>{
	const {page = 1,limit = 10,keyWord,sortBy = "new"} = req.query
	const pageInt = parseInt(page);
	const limitInt = parseInt(limit);
	// console.log("query: ",req.query);

	// const page = parseInt(req.query.page) || 1;     // default to page 1
	// const limit = parseInt(req.query.limit) || 10;  // default to 10 items per page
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
		console.log("Keyword:", keyword);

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

	const files = await File.find(filter)
	  .sort(sort) // optional: newest first
	  .skip(skip)
	  .limit(limitInt).populate('userId');

	const total = await File.countDocuments(); // total for pagination UI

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