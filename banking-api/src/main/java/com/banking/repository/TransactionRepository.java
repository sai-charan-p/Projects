package com.banking.repository;

import com.banking.entity.Transaction;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

@Repository
public interface TransactionRepository extends JpaRepository<Transaction, Long> {

	@Query("SELECT t FROM Transaction t " +
		       "LEFT JOIN t.sourceAccount sa " +
		       "LEFT JOIN t.targetAccount ta " +
		       "WHERE sa.owner.id = :userId OR ta.owner.id = :userId " +
		       "ORDER BY t.createdAt DESC")
		Page<Transaction> findByUserId(@Param("userId") Long userId, Pageable pageable);

		@Query("SELECT t FROM Transaction t " +
		       "LEFT JOIN t.sourceAccount sa " +
		       "LEFT JOIN t.targetAccount ta " +
		       "WHERE sa.id = :accountId OR ta.id = :accountId " +
		       "ORDER BY t.createdAt DESC")
		Page<Transaction> findByAccountId(@Param("accountId") Long accountId, Pageable pageable);
}