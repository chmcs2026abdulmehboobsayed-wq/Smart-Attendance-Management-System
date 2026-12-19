const notFound = (req, res, next) => {
    const error = new Error(
        `Route not found: ${req.originalUrl}`
    );

    res.status(404);

    next(error);
};

const errorHandler = (error, req, res, next) => {

    let statusCode = res.statusCode === 200
        ? 500
        : res.statusCode;

    if (error.name === "CastError") {
        statusCode = 400;
    }

    if (error.name === "ValidationError") {
        statusCode = 400;
    }

    if (error.code === 11000) {
        statusCode = 409;
    }

    res.status(statusCode).json({
        success: false,
        message: error.message || "Internal Server Error"
    });
};

module.exports = {
    notFound,
    errorHandler
};