
from app.db.database import Base, engine, SessionLocal
from app.models.job import Job


def seed_jobs():
    # Ensure all tables exist
    Base.metadata.create_all(bind=engine)

    db = SessionLocal()

    jobs = [
        {
            "title": "React Native Developer",
            "company_name": "TechNova Solutions",
            "company_logo_url": "https://img.icons8.com/color/96/react-native.png",
            "description": (
                "We are looking for a React Native Developer to build "
                "high-quality cross-platform mobile applications."
            ),
            "location": "Bengaluru, India",
            "work_mode": "hybrid",
            "employment_type": "full_time",
            "salary_min": 600000,
            "salary_max": 1200000,
            "salary_currency": "INR",
            "required_skills": [
                "React Native",
                "JavaScript",
                "TypeScript",
                "REST API",
                "Git",
            ],
            "experience_min": 0,
            "experience_max": 2,
            "application_url": "https://example.com/jobs/react-native-developer",
            "source": "seed",
        },
        {
            "title": "Backend Developer",
            "company_name": "CloudBridge Technologies",
            "company_logo_url": "https://img.icons8.com/color/96/python.png",
            "description": (
                "Join our backend engineering team to develop scalable APIs "
                "and reliable server-side applications."
            ),
            "location": "Bengaluru, India",
            "work_mode": "onsite",
            "employment_type": "full_time",
            "salary_min": 800000,
            "salary_max": 1600000,
            "salary_currency": "INR",
            "required_skills": [
                "Python",
                "FastAPI",
                "PostgreSQL",
                "REST API",
                "Docker",
            ],
            "experience_min": 0,
            "experience_max": 2,
            "application_url": "https://example.com/jobs/backend-developer",
            "source": "seed",
        },
        {
            "title": "Frontend Developer",
            "company_name": "PixelWorks",
            "company_logo_url": "https://img.icons8.com/color/96/javascript.png",
            "description": (
                "Work on modern and responsive web interfaces using "
                "JavaScript-based technologies."
            ),
            "location": "Remote, India",
            "work_mode": "remote",
            "employment_type": "full_time",
            "salary_min": 500000,
            "salary_max": 1000000,
            "salary_currency": "INR",
            "required_skills": [
                "JavaScript",
                "React",
                "TypeScript",
                "HTML",
                "CSS",
            ],
            "experience_min": 0,
            "experience_max": 2,
            "application_url": "https://example.com/jobs/frontend-developer",
            "source": "seed",
        },
        {
            "title": "Python Developer Intern",
            "company_name": "DataSphere Labs",
            "company_logo_url": "https://img.icons8.com/color/96/python.png",
            "description": (
                "Internship opportunity for developers interested in Python, "
                "backend development and data-driven applications."
            ),
            "location": "Hyderabad, India",
            "work_mode": "remote",
            "employment_type": "internship",
            "salary_min": 15000,
            "salary_max": 30000,
            "salary_currency": "INR",
            "required_skills": [
                "Python",
                "SQL",
                "Git",
                "REST API",
            ],
            "experience_min": 0,
            "experience_max": 1,
            "application_url": "https://example.com/jobs/python-intern",
            "source": "seed",
        },
    ]

    inserted_count = 0

    try:
        for job_data in jobs:
            existing_job = (
                db.query(Job)
                .filter(
                    Job.title == job_data["title"],
                    Job.company_name == job_data["company_name"],
                )
                .first()
            )

            if existing_job:
                print(
                    f"Skipped existing job: "
                    f"{job_data['title']} - {job_data['company_name']}"
                )
                continue

            db.add(Job(**job_data))
            inserted_count += 1

        db.commit()
        print(f"Successfully inserted {inserted_count} jobs.")

    except Exception:
        db.rollback()
        raise

    finally:
        db.close()


if __name__ == "__main__":
    seed_jobs()