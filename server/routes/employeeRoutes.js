import {Router} from "express"
import { createEmployees, deleteEmployee, getEmployees, updateEmployee } from "../controller/employeeController.js";
import { protect, protectAdmin } from "../middleware/auth.js";

const employeeRouter = Router();

employeeRouter.get("/",protect, protectAdmin, getEmployees)
employeeRouter.post("/",protect, protectAdmin,createEmployees)
employeeRouter.put("/:id",protect, protectAdmin,updateEmployee)
employeeRouter.delete("/:id",protect, protectAdmin,deleteEmployee)

export default employeeRouter;
