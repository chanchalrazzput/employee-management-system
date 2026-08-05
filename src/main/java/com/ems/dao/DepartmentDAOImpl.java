package com.ems.dao;

import com.ems.entity.Department;
import com.ems.util.HibernateUtil;
import org.hibernate.Session;
import org.hibernate.SessionFactory;
import org.hibernate.Transaction;
import java.util.List;

public class DepartmentDAOImpl implements DepartmentDAO {

    private final SessionFactory sessionFactory;

    public DepartmentDAOImpl() {
        this.sessionFactory = HibernateUtil.getSessionFactory();
    }

    @Override
    public void save(Department dept) {
        Transaction transaction = null;
        try (Session session = sessionFactory.openSession()) {
            transaction = session.beginTransaction();
            session.persist(dept);
            transaction.commit();
        } catch (Exception e) {
            if (transaction != null) {
                transaction.rollback();
            }
            throw new RuntimeException("Error saving department: " + e.getMessage(), e);
        }
    }

    @Override
    public Department findById(int id) {
        try (Session session = sessionFactory.openSession()) {
            return session.get(Department.class, id);
        } catch (Exception e) {
            throw new RuntimeException("Error finding department by id: " + e.getMessage(), e);
        }
    }

    @Override
    public List<Department> findAll() {
        try (Session session = sessionFactory.openSession()) {
            return session.createQuery("from Department", Department.class).list();
        } catch (Exception e) {
            throw new RuntimeException("Error fetching all departments: " + e.getMessage(), e);
        }
    }

    @Override
    public void update(Department dept) {
        Transaction transaction = null;
        try (Session session = sessionFactory.openSession()) {
            transaction = session.beginTransaction();
            session.merge(dept);
            transaction.commit();
        } catch (Exception e) {
            if (transaction != null) {
                transaction.rollback();
            }
            throw new RuntimeException("Error updating department: " + e.getMessage(), e);
        }
    }

    @Override
    public void delete(int id) {
        Transaction transaction = null;
        try (Session session = sessionFactory.openSession()) {
            transaction = session.beginTransaction();
            Department dept = session.get(Department.class, id);
            if (dept != null) {
                session.remove(dept);
            }
            transaction.commit();
        } catch (Exception e) {
            if (transaction != null) {
                transaction.rollback();
            }
            throw new RuntimeException("Error deleting department: " + e.getMessage(), e);
        }
    }
}
