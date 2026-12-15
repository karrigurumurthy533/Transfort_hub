import { Attendance, Admin, Driver } from '../models/index.js';
import ApiError from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const isDate = (value) => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`));

export const listTeamAttendance = asyncHandler(async (req, res) => {
  const { from, to } = req.query;
  if ((from !== undefined && !isDate(String(from))) || (to !== undefined && !isDate(String(to)))) {
    throw new ApiError(400, 'from and to must be valid dates in YYYY-MM-DD format');
  }
  if (from && to && from > to) throw new ApiError(400, 'from must be on or before to');

  const driverFilter = {};
  if (req.authUser.role === 'unit_manager') {
    driverFilter.$or = [
      { assigned_unit_manager_id: req.authUser.id },
      { assigned_unit_id: req.authUser.id },
    ];
  } else if (req.authUser.role === 'project_manager') {
    const unitManagerIds = await Admin.find({ role: 'unit_manager', created_by: req.authUser.id }).distinct('_id');
    if (!unitManagerIds.length) return res.json({ attendance: [], total: 0, page: 1, limit: 50 });
    driverFilter.$or = [
      { assigned_unit_manager_id: { $in: unitManagerIds } },
      { assigned_unit_id: { $in: unitManagerIds } },
    ];
  }

  const driverIds = req.authUser.role === 'admin'
    ? await Driver.find({}).distinct('_id')
    : await Driver.find(driverFilter).distinct('_id');
  const attendanceFilter = { driver_id: { $in: driverIds } };
  if (from || to) attendanceFilter.attendance_date = {
    ...(from ? { $gte: String(from) } : {}),
    ...(to ? { $lte: String(to) } : {}),
  };

  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const parsedLimit = Number.parseInt(req.query.limit, 10);
  const limit = Number.isInteger(parsedLimit) && parsedLimit > 0 ? Math.min(parsedLimit, 200) : 50;
  const [records, total] = await Promise.all([
    Attendance.find(attendanceFilter)
      .populate({
        path: 'driver_id',
        select: 'full_name user_code assigned_unit_manager_id assigned_unit_id',
        populate: [
          { path: 'assigned_unit_manager_id', select: 'full_name user_code' },
          { path: 'assigned_unit_id', select: 'full_name user_code' },
        ],
      })
      .sort({ attendance_date: -1, check_in_at: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Attendance.countDocuments(attendanceFilter),
  ]);

  res.json({
    attendance: records.map((record) => {
      const driver = record.driver_id;
      const manager = driver?.assigned_unit_manager_id || driver?.assigned_unit_id || null;
      return {
        id: String(record._id),
        attendance_date: record.attendance_date,
        check_in_at: record.check_in_at,
        check_out_at: record.check_out_at ?? null,
        duration_seconds: record.duration_seconds ?? null,
        driver: driver ? {
          id: String(driver._id), full_name: driver.full_name, user_code: driver.user_code,
          unit_manager_name: manager?.full_name ?? null, unit_manager_code: manager?.user_code ?? null,
        } : null,
      };
    }),
    total,
    page,
    limit,
  });
});
