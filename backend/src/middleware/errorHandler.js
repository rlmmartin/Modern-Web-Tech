const errorHandler = (err, req, res, next) => {
  console.error("Error:", err.message);

  // changed by raymond
  // provide consistent JSON error responses across the API
  res.status(err.statusCode || 500).json({
    success: false,
    message: err.message || "Internal Server Error",
    path: req.originalUrl,
  });
};

export default errorHandler;