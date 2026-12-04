// Preserve the existing explicit directory intent, including rejection of
// duplicate values. Never infer directory intent from city, country or dates.
export function isAppHotelDirectory(path:string,query:URLSearchParams):boolean{
 if(path!=="/app/hotels")return false;
 const directory=query.getAll("directory"),view=query.getAll("view");
 return (directory.length===1&&directory[0]==="1")||(view.length===1&&view[0]==="directory");
}
