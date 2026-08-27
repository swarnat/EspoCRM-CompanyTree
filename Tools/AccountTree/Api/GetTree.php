<?php

namespace Espo\Modules\CompanyStructure\Tools\AccountTree\Api;

use Espo\Core\Acl;
use Espo\Core\Acl\Table;
use Espo\Core\Api\Action;
use Espo\Core\Api\Request;
use Espo\Core\Api\Response;
use Espo\Core\Api\ResponseComposer;
use Espo\Core\Exceptions\Forbidden;
use Espo\Core\Record\ServiceContainer as RecordServiceContainer;
use Espo\Core\Select\SelectBuilderFactory;
use Espo\Modules\Crm\Entities\Account;
use Espo\ORM\Entity;
use Espo\ORM\EntityManager;

/**
 * Returns the Account hierarchy in the format expected by TreeCollection.
 */
class GetTree implements Action
{
    private const INITIAL_DEPTH = 2;
    private const PARENT_ID = 'cParentId';
    private const PARENT_TYPE = 'cParentType';

    public function __construct(
        private Acl $acl,
        private EntityManager $entityManager,
        private RecordServiceContainer $recordServiceContainer,
        private SelectBuilderFactory $selectBuilderFactory,
    ) {}

    public function process(Request $request): Response
    {
        if (!$this->acl->checkScope(Account::ENTITY_TYPE, Table::ACTION_READ)) {
            throw new Forbidden();
        }

        $parentId = $request->getQueryParam('parentId');
        $currentId = $request->getQueryParam('currentId');
        $openPath = null;

        if (is_string($parentId) && $parentId !== '') {
            $list = $this->getLevel($parentId, 0);
        } elseif (is_string($currentId) && $currentId !== '') {
            [$list, $openPath] = $this->getFocusedTree($currentId);
        } else {
            $list = $this->getLevel(null, 0);
        }

        return ResponseComposer::json([
            'list' => $list,
            'path' => [],
            'data' => null,
            'openPath' => $openPath,
        ]);
    }

    /** @return array{array<int, array<string, mixed>>, array<int, string>} */
    private function getFocusedTree(string $currentId): array
    {
        $path = [];
        $visitedIdList = [];
        $entity = $this->findReadable($currentId);

        while ($entity) {
            $id = $entity->getId();

            if (in_array($id, $visitedIdList, true)) {
                break;
            }

            $visitedIdList[] = $id;
            array_unshift($path, $id);

            $parentId = $entity->get(self::PARENT_ID);
            $parentType = $entity->get(self::PARENT_TYPE);

            if (!$parentId || ($parentType && $parentType !== Account::ENTITY_TYPE)) {
                break;
            }

            $parent = $this->findReadable($parentId);

            if (!$parent) {
                break;
            }

            $entity = $parent;
        }

        if (!$entity) {
            return [[], []];
        }

        // openPath contains nodes that need to be unfolded. The current record
        // itself must not be unfolded automatically; it may be a leaf node.
        array_pop($path);

        return [[$this->buildBranch($entity, 0)], $path];
    }

    private function findReadable(string $id): ?Entity
    {
        $query = $this->selectBuilderFactory
            ->create()
            ->from(Account::ENTITY_TYPE)
            ->withStrictAccessControl()
            ->buildQueryBuilder()
            ->where(['id' => $id])
            ->build();

        return $this->entityManager
            ->getRDBRepository(Account::ENTITY_TYPE)
            ->clone($query)
            ->findOne();
    }

    /** @return array<string, mixed> */
    private function buildBranch(Entity $entity, int $level): array
    {
        $item = $this->toTreeItem($entity);
        $item['childList'] = $level < self::INITIAL_DEPTH - 1 ?
            $this->getLevel($entity->getId(), $level + 1) :
            null;

        return $item;
    }

    /** @return array<int, array<string, mixed>> */
    private function getLevel(?string $parentId, int $level): array
    {
        $where = $parentId === null ?
            [self::PARENT_ID => null] :
            [
                self::PARENT_ID => $parentId,
                self::PARENT_TYPE => Account::ENTITY_TYPE,
            ];

        $query = $this->selectBuilderFactory
            ->create()
            ->from(Account::ENTITY_TYPE)
            ->withStrictAccessControl()
            ->buildQueryBuilder()
            ->where($where)
            ->order('name')
            ->build();

        $collection = $this->entityManager
            ->getRDBRepository(Account::ENTITY_TYPE)
            ->clone($query)
            ->find();

        $result = [];

        foreach ($collection as $entity) {
            $result[] = $this->buildBranch($entity, $level);
        }

        return $result;
    }

    /** @return array<string, mixed> */
    private function toTreeItem(Entity $entity): array
    {
        $this->recordServiceContainer
            ->get(Account::ENTITY_TYPE)
            ->prepareEntityForOutput($entity);

        return get_object_vars($entity->getValueMap());
    }
}
